const mongoose = require("mongoose");

const {
  redactMongoUri,
  sanitizeError,
} = require("../utils/redactMongoUri");

const CACHE_KEY = "__mizanMongoose";

const CONNECTION_STATES = Object.freeze({
  disconnected: 0,
  connected: 1,
  connecting: 2,
  disconnecting: 3,
});

const getCache = () => {
  if (!globalThis[CACHE_KEY]) {
    globalThis[CACHE_KEY] = {
      conn: null,
      promise: null,
    };
  }

  return globalThis[CACHE_KEY];
};

/**
 * Only intended for tests and deliberate reconnect handling.
 */
const resetConnectionCache = () => {
  const cache = getCache();

  cache.conn = null;
  cache.promise = null;
};

const CONNECT_OPTIONS = Object.freeze({
  // Fail fast instead of buffering queries while disconnected.
  bufferCommands: false,
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 60_000,
  serverSelectionTimeoutMS: 5_000,
  connectTimeoutMS: 10_000,
  socketTimeoutMS: 45_000,
});

const LOCAL_TIMEOUT_MS = 30_000;

/**
 * Resolve Mongoose connection options for the current runtime.
 *
 * Production and Vercel serverless invocations keep tight 5s/10s timeouts to
 * fail fast, whereas local development allows 30s so higher-latency remote
 * Atlas handshakes do not time out prematurely.
 */
const resolveConnectOptions = (
  nodeEnv = process.env.NODE_ENV,
  vercel = process.env.VERCEL
) => {
  const isProduction = nodeEnv === "production" || vercel === "1";

  if (isProduction) {
    return CONNECT_OPTIONS;
  }

  return Object.freeze({
    ...CONNECT_OPTIONS,
    serverSelectionTimeoutMS: LOCAL_TIMEOUT_MS,
    connectTimeoutMS: LOCAL_TIMEOUT_MS,
  });
};

/**
 * Wait for a connection that is already in the connecting state.
 *
 * This path never calls mongoose.connect(), so it cannot open a second
 * connection alongside the one the driver is already opening.
 */
const waitForConnection = () => {
  const connection = mongoose.connection;

  if (connection.readyState === CONNECTION_STATES.connected) {
    return Promise.resolve(mongoose);
  }

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      connection.off("connected", onConnected);
      connection.off("open", onConnected);
      connection.off("error", onError);
      connection.off("disconnected", onDisconnected);
    };

    const onConnected = () => {
      cleanup();
      resolve(mongoose);
    };

    const onError = (error) => {
      cleanup();
      reject(error);
    };

    const onDisconnected = () => {
      cleanup();
      reject(
        new Error("MongoDB disconnected before the connection became ready")
      );
    };

    connection.once("connected", onConnected);
    connection.once("open", onConnected);
    connection.once("error", onError);
    connection.once("disconnected", onDisconnected);

    // Close the race where the state changed between the initial check and
    // listener registration.
    if (connection.readyState === CONNECTION_STATES.connected) {
      cleanup();
      resolve(mongoose);
    } else if (connection.readyState === CONNECTION_STATES.disconnected) {
      cleanup();
      reject(new Error("MongoDB connection is not ready"));
    }
  });
};

/**
 * Wait for an in-progress disconnect to finish before reconnecting.
 *
 * Mongoose emits both "disconnected" (when readyState becomes 0) and "close".
 * Waiting prevents a new client from being opened while the old one is still
 * shutting down. This does not call mongoose.disconnect(), so active requests
 * are not interrupted.
 */
const waitForDisconnection = () => {
  const connection = mongoose.connection;

  if (connection.readyState === CONNECTION_STATES.disconnected) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const cleanup = () => {
      connection.off("disconnected", onDisconnected);
      connection.off("close", onClose);
    };

    const onDisconnected = () => {
      cleanup();
      resolve();
    };

    const onClose = () => {
      cleanup();
      resolve();
    };

    connection.once("disconnected", onDisconnected);
    connection.once("close", onClose);

    if (connection.readyState === CONNECTION_STATES.disconnected) {
      cleanup();
      resolve();
    }
  });
};

const openConnection = async ({ closeStale = false } = {}) => {
  // Do not start a replacement while the driver is still shutting down.
  while (
    mongoose.connection.readyState === CONNECTION_STATES.disconnecting
  ) {
    await waitForDisconnection();
  }

  // Someone else is already connecting; share that attempt instead of
  // starting a conflicting one.
  if (mongoose.connection.readyState === CONNECTION_STATES.connecting) {
    return waitForConnection();
  }

  if (mongoose.connection.readyState === CONNECTION_STATES.connected) {
    return mongoose;
  }

  // Only close a connection the driver already reports as disconnected. This
  // releases stale sockets without interrupting connected or connecting
  // requests.
  if (closeStale) {
    try {
      await mongoose.disconnect();
    } catch (error) {
      sanitizeError(error);

      console.error(
        "MongoDB stale connection cleanup failed:",
        redactMongoUri(error && error.message)
      );
    }
  }

  return mongoose.connect(process.env.MONGO_URI, resolveConnectOptions());
};

/**
 * Connect to MongoDB and reuse the connection across warm invocations.
 *
 * All callers share one in-flight promise, including callers that arrive while
 * an attempt is failing. A failed attempt clears the cache so the next request
 * can retry. Connecting/disconnecting states are awaited rather than raced.
 */
const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is missing");
  }

  const cache = getCache();

  // Share the in-flight attempt, whether it eventually resolves or rejects.
  if (cache.promise) {
    return cache.promise;
  }

  const state = mongoose.connection.readyState;

  if (state === CONNECTION_STATES.connected) {
    if (!cache.conn) {
      cache.conn = mongoose;
      console.log("MongoDB Connected");
    }

    return cache.conn;
  }

  // A cached connection is stale. Close it only when the driver already
  // reports a disconnected state; states 2 and 3 are handled in
  // openConnection() without interrupting active work.
  const closeStale =
    Boolean(cache.conn) && state === CONNECTION_STATES.disconnected;

  if (cache.conn) {
    resetConnectionCache();
  }

  const pending = openConnection({ closeStale })
    .then((connection) => {
      cache.conn = connection;
      cache.promise = null;

      const host =
        connection && connection.connection
          ? connection.connection.host
          : undefined;

      console.log(
        host ? `MongoDB Connected: ${host}` : "MongoDB Connected"
      );

      return connection;
    })
    .catch((error) => {
      cache.conn = null;
      cache.promise = null;

      sanitizeError(error);

      throw error;
    });

  cache.promise = pending;

  return pending;
};

connectDB.redactMongoUri = redactMongoUri;
connectDB.sanitizeError = sanitizeError;
connectDB.resetConnectionCache = resetConnectionCache;
connectDB.CONNECT_OPTIONS = CONNECT_OPTIONS;
connectDB.resolveConnectOptions = resolveConnectOptions;
connectDB.CONNECTION_STATES = CONNECTION_STATES;

module.exports = connectDB;
