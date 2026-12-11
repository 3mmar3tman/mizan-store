const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const app = require("../src/app");
const connectDB = require("../src/config/db");
const mongoose = require("mongoose");
const {
  resolveTrustProxy,
  DEFAULT_PRODUCTION_TRUST_PROXY,
} = require("../src/config/trustProxy");

const backendRoot = path.resolve(__dirname, "..");

const withServer = async (run) => {
  const server = app.listen(0);

  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const { port } = server.address();

  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

const withoutMongoUri = async (run) => {
  const previous = process.env.MONGO_URI;

  delete process.env.MONGO_URI;

  try {
    return await run();
  } finally {
    if (previous !== undefined) {
      process.env.MONGO_URI = previous;
    }
  }
};

test.beforeEach(() => {
  connectDB.resetConnectionCache();
});

test.afterEach(() => {
  connectDB.resetConnectionCache();
});

test("importing the app does not start a listener", () => {
  const output = execFileSync(
    process.execPath,
    ["-e", "require('./src/app'); console.log('app-import-ok')"],
    {
      cwd: backendRoot,
      encoding: "utf8",
      timeout: 10_000,
    }
  );

  assert.match(output, /app-import-ok/);
});

test("GET /api/health keeps the existing response contract", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, {
      success: true,
      message: "MIZAN API is running!",
    });
  });
});

test("GET /api/health/ready returns 503 when the database is unavailable", async () => {
  await withoutMongoUri(async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health/ready`);
      const body = await response.json();

      assert.equal(response.status, 503);
      assert.equal(body.success, false);
      assert.match(body.message, /Database unavailable/);
    });
  });
});

test("GET /api/health/ready reports connected when the database is ready", async () => {
  const originalConnect = mongoose.connect;
  const originalReadyState = Object.getOwnPropertyDescriptor(
    mongoose.connection,
    "readyState"
  );
  const previousUri = process.env.MONGO_URI;
  let calls = 0;

  mongoose.connect = async () => {
    calls += 1;

    Object.defineProperty(mongoose.connection, "readyState", {
      configurable: true,
      value: 1,
    });

    return { connection: { host: "db.example.test" } };
  };

  Object.defineProperty(mongoose.connection, "readyState", {
    configurable: true,
    value: 0,
  });

  process.env.MONGO_URI = "mongodb://example.test/mizan";
  connectDB.resetConnectionCache();

  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health/ready`);
      const body = await response.json();

      assert.equal(response.status, 200);
      assert.deepEqual(body, {
        success: true,
        message: "MIZAN API is ready!",
        database: "connected",
      });
    });

    assert.equal(calls, 1);
  } finally {
    mongoose.connect = originalConnect;

    if (originalReadyState) {
      Object.defineProperty(
        mongoose.connection,
        "readyState",
        originalReadyState
      );
    } else {
      delete mongoose.connection.readyState;
    }

    if (previousUri === undefined) {
      delete process.env.MONGO_URI;
    } else {
      process.env.MONGO_URI = previousUri;
    }

    connectDB.resetConnectionCache();
  }
});

test("database-backed routes return 503 when the database is unavailable", async () => {
  await withoutMongoUri(async () => {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/products`);
      const body = await response.json();

      assert.equal(response.status, 503);
      assert.equal(body.success, false);
      assert.match(body.message, /Database unavailable/);
    });
  });
});

test("applies a safe numeric trust proxy setting", () => {
  const trustProxy = app.get("trust proxy");

  assert.notEqual(trustProxy, true);
  assert.ok(
    trustProxy === false || Number.isInteger(trustProxy),
    "trust proxy must be false or an integer hop count"
  );
});

test("resolves TRUST_PROXY defaults and numeric values", () => {
  assert.equal(
    resolveTrustProxy("", "production"),
    DEFAULT_PRODUCTION_TRUST_PROXY
  );
  assert.equal(
    resolveTrustProxy("", undefined, "1"),
    DEFAULT_PRODUCTION_TRUST_PROXY
  );
  assert.equal(resolveTrustProxy("", "development"), false);
  assert.equal(resolveTrustProxy("", "development", "1"), 1);
  assert.equal(resolveTrustProxy("2", "production"), 2);
  assert.equal(resolveTrustProxy("0", "development"), 0);
  assert.equal(resolveTrustProxy("false", "production"), false);
  assert.equal(resolveTrustProxy(2, "production"), 2);
  assert.equal(resolveTrustProxy(0, "production"), 0);
  assert.equal(resolveTrustProxy(false, "production"), false);
  assert.equal(resolveTrustProxy(" 2 ", "production"), 2);
  assert.equal(resolveTrustProxy("\t3\n", "production"), 3);
});

test("rejects unsafe or invalid TRUST_PROXY values", () => {
  assert.throws(
    () => resolveTrustProxy("true", "production"),
    /numeric hop count/
  );
  assert.throws(
    () => resolveTrustProxy(true, "production"),
    /numeric hop count/
  );
  assert.throws(
    () => resolveTrustProxy(" true ", "production"),
    /numeric hop count/
  );

  for (const value of [
    "   ",
    "\t\n",
    "0x10",
    "0X10",
    "1e2",
    "1E2",
    "1e-2",
    "-1",
    "1.5",
    "1.0",
    "+1",
    "1_000",
    "Infinity",
    "NaN",
    "all",
  ]) {
    assert.throws(
      () => resolveTrustProxy(value, "production"),
      /non-negative integer/,
      `expected ${JSON.stringify(value)} to be rejected`
    );
  }
});
