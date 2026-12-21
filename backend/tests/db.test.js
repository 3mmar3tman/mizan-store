const test = require("node:test");
const assert = require("node:assert/strict");
const { inspect } = require("node:util");

const mongoose = require("mongoose");
const connectDB = require("../src/config/db");
const errorHandler = require("../src/middlewares/error.middleware");

const setReadyState = (value) => {
  Object.defineProperty(mongoose.connection, "readyState", {
    configurable: true,
    value,
  });
};

const clearReadyState = () => {
  delete mongoose.connection.readyState;
};

const withMongoUri = async (value, run) => {
  const previous = process.env.MONGO_URI;

  if (value === undefined) {
    delete process.env.MONGO_URI;
  } else {
    process.env.MONGO_URI = value;
  }

  try {
    return await run();
  } finally {
    if (previous === undefined) {
      delete process.env.MONGO_URI;
    } else {
      process.env.MONGO_URI = previous;
    }
  }
};

const originalConnect = mongoose.connect;
const originalDisconnect = mongoose.disconnect;

test.beforeEach(() => {
  connectDB.resetConnectionCache();
});

test.afterEach(() => {
  mongoose.connect = originalConnect;
  mongoose.disconnect = originalDisconnect;
  clearReadyState();
  connectDB.resetConnectionCache();
});

test("shares one in-flight connection across concurrent callers", async () => {
  let calls = 0;
  let resolveConnect;

  mongoose.connect = () => {
    calls += 1;
    return new Promise((resolve) => {
      resolveConnect = resolve;
    });
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    const first = connectDB();
    const second = connectDB();

    assert.equal(calls, 1);

    const connection = { connection: { host: "db.example.test" } };

    resolveConnect(connection);

    const [firstResult, secondResult] = await Promise.all([
      first,
      second,
    ]);

    assert.equal(firstResult, connection);
    assert.equal(secondResult, connection);
    assert.equal(calls, 1);
  });
});

test("reuses a cached connection while the driver is ready", async () => {
  let calls = 0;
  const connection = { connection: { host: "db.example.test" } };

  mongoose.connect = async () => {
    calls += 1;
    setReadyState(1);
    return connection;
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    const first = await connectDB();
    const second = await connectDB();

    assert.equal(first, connection);
    assert.equal(second, connection);
    assert.equal(calls, 1);
  });
});

test("clears a failed promise and retries on the next call", async () => {
  let attempts = 0;
  const connection = { connection: { host: "db.example.test" } };

  mongoose.connect = async () => {
    attempts += 1;

    if (attempts === 1) {
      throw new Error(
        "mongodb://user:secret@cluster.example.test/mizan failed"
      );
    }

    return connection;
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    await assert.rejects(connectDB(), (error) => {
      assert.match(error.message, /redacted-mongodb-uri/);
      assert.ok(!error.message.includes("user:secret"));
      return true;
    });

    const result = await connectDB();

    assert.equal(result, connection);
    assert.equal(attempts, 2);
  });
});

test("reconnects when a cached connection is no longer ready", async () => {
  let calls = 0;
  let disconnectCalls = 0;
  const connection = { connection: { host: "db.example.test" } };

  mongoose.disconnect = async () => {
    disconnectCalls += 1;
  };

  mongoose.connect = async () => {
    calls += 1;
    setReadyState(1);
    return connection;
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    await connectDB();
    assert.equal(calls, 1);
    assert.equal(disconnectCalls, 0);

    setReadyState(0);

    await connectDB();
    assert.equal(calls, 2);
    assert.equal(disconnectCalls, 1);
  });
});

test("shares one failing in-flight attempt and retries afterward", async () => {
  let attempts = 0;
  let rejectFirst;
  const connection = { connection: { host: "db.example.test" } };

  mongoose.connect = () => {
    attempts += 1;

    if (attempts === 1) {
      return new Promise((resolve, reject) => {
        rejectFirst = reject;
      });
    }

    setReadyState(1);
    return Promise.resolve(connection);
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    const first = connectDB();
    const second = connectDB();

    assert.equal(attempts, 1);

    const settled = Promise.allSettled([first, second]);

    rejectFirst(
      new Error("mongodb://user:secret@host/mizan failed")
    );

    const results = await settled;

    for (const result of results) {
      assert.equal(result.status, "rejected");
      assert.match(result.reason.message, /redacted-mongodb-uri/);
      assert.ok(!result.reason.message.includes("user:secret"));
    }

    const result = await connectDB();

    assert.equal(result, connection);
    assert.equal(attempts, 2);
  });
});

test("waits for connecting state without opening a conflicting connection", async () => {
  let calls = 0;

  mongoose.connect = async () => {
    calls += 1;
    return { connection: { host: "db.example.test" } };
  };

  setReadyState(2);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    const pending = connectDB();

    assert.equal(calls, 0);

    setReadyState(1);
    mongoose.connection.emit("connected");

    const result = await pending;

    assert.equal(result, mongoose);
    assert.equal(calls, 0);
  });
});

test("waits for disconnecting state before reconnecting", async () => {
  let calls = 0;
  let disconnectCalls = 0;
  const connection = { connection: { host: "db.example.test" } };

  mongoose.disconnect = async () => {
    disconnectCalls += 1;
  };

  mongoose.connect = async () => {
    calls += 1;
    setReadyState(1);
    return connection;
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    const first = await connectDB();

    assert.equal(first, connection);
    assert.equal(calls, 1);

    setReadyState(3);

    const pending = connectDB();

    assert.equal(calls, 1);
    assert.equal(disconnectCalls, 0);

    setReadyState(0);
    mongoose.connection.emit("disconnected");

    const result = await pending;

    assert.equal(result, connection);
    assert.equal(calls, 2);
    assert.equal(disconnectCalls, 0);
  });
});

test("rejects without connecting when MONGO_URI is missing", async () => {
  let called = false;

  mongoose.connect = async () => {
    called = true;
    return {};
  };

  await withMongoUri(undefined, async () => {
    await assert.rejects(connectDB(), /MONGO_URI is missing/);
    assert.equal(called, false);
  });
});

test("redacts MongoDB URIs from messages", () => {
  const message = "failed to connect to mongodb+srv://user:pw@host/db";

  assert.equal(
    connectDB.redactMongoUri(message),
    "failed to connect to [redacted-mongodb-uri]"
  );
  assert.equal(connectDB.redactMongoUri(undefined), undefined);
});

test("redacts MongoDB URIs from error stacks and nested driver errors", async () => {
  mongoose.connect = async () => {
    const error = new Error(
      "outer failure mongodb://user:secret@host/mizan"
    );

    error.reason = new Error(
      "inner failure mongodb+srv://user:secret@host/mizan"
    );

    throw error;
  };

  setReadyState(0);

  await withMongoUri("mongodb://example.test/mizan", async () => {
    await assert.rejects(connectDB(), (error) => {
      assert.ok(!error.message.includes("user:secret"));
      assert.ok(!error.stack.includes("user:secret"));
      assert.ok(!error.reason.message.includes("user:secret"));
      assert.match(error.message, /redacted-mongodb-uri/);
      assert.match(error.reason.message, /redacted-mongodb-uri/);
      return true;
    });
  });
});

test("sanitizes nested causes, driver reasons, and AggregateError entries", () => {
  const cause = new Error(
    "cause mongodb://user:secret@host/db"
  );
  const reason = {
    message: "reason mongodb+srv://user:secret@host/db",
  };
  const aggregate = new AggregateError(
    [new Error("aggregate child mongodb://user:secret@host/db")],
    "aggregate mongodb://user:secret@host/db"
  );
  const error = new Error(
    "outer mongodb://user:secret@host/db"
  );

  error.cause = cause;
  error.reason = reason;
  error.errors = aggregate.errors;
  error.errorResponse = {
    errmsg: "response mongodb://user:secret@host/db",
  };
  error.details = {
    uri: "mongodb://user:secret@host/db",
  };

  connectDB.sanitizeError(error);

  assert.ok(!error.message.includes("user:secret"));
  assert.ok(!error.stack.includes("user:secret"));
  assert.ok(!cause.message.includes("user:secret"));
  assert.ok(!reason.message.includes("user:secret"));
  assert.ok(
    !aggregate.errors[0].message.includes("user:secret")
  );
  assert.ok(
    !error.errorResponse.errmsg.includes("user:secret")
  );
  assert.ok(!error.details.uri.includes("user:secret"));
});

test("generic error logging and responses cannot leak MongoDB URIs", () => {
  const originalConsoleError = console.error;
  const previousNodeEnv = process.env.NODE_ENV;
  const logs = [];

  console.error = (...args) => {
    logs.push(
      args.map((arg) => inspect(arg, { depth: null })).join(" ")
    );
  };
  process.env.NODE_ENV = "development";

  try {
    const error = new Error(
      "outer mongodb://user:secret@host/db"
    );

    error.cause = new Error(
      "cause mongodb://user:secret@host/db"
    );
    error.errors = [
      new Error("aggregate mongodb://user:secret@host/db"),
    ];
    error.details = {
      uri: "mongodb://user:secret@host/db",
    };

    const res = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    errorHandler(error, {}, res, () => {});

    const output = `${logs.join("\n")}\n${JSON.stringify(
      res.body
    )}`;

    assert.ok(!output.includes("user:secret"));
    assert.match(output, /redacted-mongodb-uri/);
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.success, false);
    assert.equal(res.body.status, "error");
  } finally {
    console.error = originalConsoleError;

    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  }
});

test("redacts connection strings even from read-only error properties", () => {
  const originalConsoleError = console.error;
  const previousNodeEnv = process.env.NODE_ENV;
  const logs = [];

  console.error = (...args) => {
    logs.push(
      args.map((arg) => inspect(arg, { depth: null })).join(" ")
    );
  };
  process.env.NODE_ENV = "development";

  try {
    const cause = new Error(
      "cause mongodb://user:secret@host/db"
    );
    const error = new Error(
      "frozen mongodb://user:secret@host/db"
    );

    error.cause = cause;
    Object.freeze(cause);
    Object.freeze(error);

    const res = {
      statusCode: null,
      body: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    errorHandler(error, {}, res, () => {});

    const output = `${logs.join("\n")}\n${JSON.stringify(
      res.body
    )}`;

    assert.ok(!output.includes("user:secret"));
    assert.match(output, /redacted-mongodb-uri/);
    assert.equal(res.statusCode, 500);
  } finally {
    console.error = originalConsoleError;

    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  }
});

test("maps database connectivity errors to a controlled 503", () => {
  const res = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  errorHandler(
    {
      name: "MongoNetworkError",
      message: "connection reset by peer",
    },
    {},
    res,
    () => {}
  );

  assert.equal(res.statusCode, 503);
  assert.equal(res.body.success, false);
  assert.equal(
    res.body.message,
    "Database unavailable. Please try again later."
  );
});

test("uses relaxed connection timeouts locally while keeping fast-fail in production", () => {
  const localOptions = connectDB.resolveConnectOptions("development", undefined);
  assert.equal(localOptions.serverSelectionTimeoutMS, 30_000);
  assert.equal(localOptions.connectTimeoutMS, 30_000);
  assert.equal(localOptions.bufferCommands, false);

  const prodOptions = connectDB.resolveConnectOptions("production", undefined);
  assert.equal(prodOptions.serverSelectionTimeoutMS, 5_000);
  assert.equal(prodOptions.connectTimeoutMS, 10_000);

  const vercelOptions = connectDB.resolveConnectOptions("development", "1");
  assert.equal(vercelOptions.serverSelectionTimeoutMS, 5_000);
  assert.equal(vercelOptions.connectTimeoutMS, 10_000);
});
