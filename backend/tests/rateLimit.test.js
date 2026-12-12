const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const {
  UpstashRateLimitStore,
  createRateLimitStores,
  resolveRedisConfig,
} = require("../src/config/rateLimitStore");

const backendRoot = path.resolve(__dirname, "..");

const baseEnv = {
  NODE_ENV: "development",
};

test("falls back to the in-memory store outside production", () => {
  assert.equal(resolveRedisConfig(baseEnv), null);
  assert.equal(
    resolveRedisConfig({ ...baseEnv, NODE_ENV: "test" }),
    null
  );
});

test("uses Upstash when both REST values are configured", () => {
  assert.deepEqual(
    resolveRedisConfig({
      ...baseEnv,
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "token",
    }),
    {
      url: "https://example.upstash.io",
      token: "token",
    }
  );
});

test("supports Vercel KV aliases and trims surrounding whitespace", () => {
  assert.deepEqual(
    resolveRedisConfig({
      ...baseEnv,
      KV_REST_API_URL: "  https://example.upstash.io  ",
      KV_REST_API_TOKEN: "  token  ",
    }),
    {
      url: "https://example.upstash.io",
      token: "token",
    }
  );
});

test("rejects partially configured Redis credentials", () => {
  assert.throws(
    () =>
      resolveRedisConfig({
        ...baseEnv,
        UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      }),
    /configuration is incomplete/
  );

  assert.throws(
    () =>
      resolveRedisConfig({
        ...baseEnv,
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
    /configuration is incomplete/
  );
});

test("requires a shared store in production", () => {
  assert.throws(
    () => resolveRedisConfig({ NODE_ENV: "production" }),
    /requires Upstash Redis in production/
  );

  assert.throws(
    () => resolveRedisConfig({ VERCEL_ENV: "production" }),
    /requires Upstash Redis in production/
  );
});

test("allows an explicit single-instance memory opt-out", () => {
  assert.equal(
    resolveRedisConfig({
      NODE_ENV: "production",
      RATE_LIMIT_STORE: " memory ",
    }),
    null
  );
});

test("rejects unknown store modes and Redis mode without credentials", () => {
  assert.throws(
    () =>
      resolveRedisConfig({
        ...baseEnv,
        RATE_LIMIT_STORE: "foo",
      }),
    /RATE_LIMIT_STORE must be/
  );

  assert.throws(
    () =>
      resolveRedisConfig({
        ...baseEnv,
        RATE_LIMIT_STORE: "redis",
      }),
    /requires Upstash REST URL and token/
  );
});

test("production startup fails closed when Redis is not configured", () => {
  const env = {
    PATH: process.env.PATH,
    NODE_ENV: "production",
  };

  const result = spawnSync(
    process.execPath,
    [
      "-e",
      "require('./src/middlewares/rateLimit.middleware')",
    ],
    {
      cwd: backendRoot,
      encoding: "utf8",
      timeout: 15_000,
      env,
    }
  );

  assert.notEqual(result.status, 0);
  assert.match(
    result.stderr,
    /requires Upstash Redis in production/
  );
});

const createFakeClient = () => {
  const calls = [];

  return {
    calls,
    async eval(...args) {
      calls.push(["eval", ...args]);
      return [3, 1_500];
    },
    async decr(key) {
      calls.push(["decr", key]);
      return 2;
    },
    async del(key) {
      calls.push(["del", key]);
      return 1;
    },
  };
};

test("increments atomically through the Redis store", async () => {
  const client = createFakeClient();
  const store = new UpstashRateLimitStore({
    client,
    prefix: "mizan:test:",
  });

  store.init({ windowMs: 60_000 });

  const before = Date.now();
  const result = await store.increment("127.0.0.1");
  const after = Date.now();

  assert.equal(result.totalHits, 3);
  assert.ok(result.resetTime instanceof Date);
  assert.ok(result.resetTime.getTime() >= before + 1_500);
  assert.ok(result.resetTime.getTime() <= after + 1_500);

  assert.equal(client.calls[0][0], "eval");
  assert.deepEqual(client.calls[0][2], ["mizan:test:127.0.0.1"]);
  assert.deepEqual(client.calls[0][3], ["60000"]);
  assert.equal(store.localKeys, false);
});

test("decrements and resets the prefixed Redis key", async () => {
  const client = createFakeClient();
  const store = new UpstashRateLimitStore({
    client,
    prefix: "mizan:test:",
  });

  await store.decrement("client");
  await store.resetKey("client");

  assert.deepEqual(client.calls, [
    ["decr", "mizan:test:client"],
    ["del", "mizan:test:client"],
  ]);
});

test("propagates Redis failures so the limiter fails closed", async () => {
  const store = new UpstashRateLimitStore({
    prefix: "mizan:test:",
    client: {
      async eval() {
        throw new Error("redis unavailable");
      },
      async decr() {},
      async del() {},
    },
  });

  await assert.rejects(
    store.increment("client"),
    /redis unavailable/
  );
});

test("creates distinct stores per limiter and shares one client", () => {
  const client = createFakeClient();
  const stores = createRateLimitStores({
    client,
    prefixes: ["mizan:api:", "mizan:auth:"],
  });

  assert.equal(stores.length, 2);
  assert.notEqual(stores[0], stores[1]);
  assert.equal(stores[0].client, client);
  assert.equal(stores[1].client, client);
  assert.equal(stores[0].prefix, "mizan:api:");
  assert.equal(stores[1].prefix, "mizan:auth:");
});

test("omits stores when Redis is not configured outside production", () => {
  const stores = createRateLimitStores({
    env: { NODE_ENV: "test" },
    prefixes: ["mizan:api:", "mizan:auth:"],
  });

  assert.deepEqual(stores, [undefined, undefined]);
});
