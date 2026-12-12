const { Redis } = require("@upstash/redis");

const UPSTASH_URL_KEYS = Object.freeze([
  "UPSTASH_REDIS_REST_URL",
  "KV_REST_API_URL",
]);

const UPSTASH_TOKEN_KEYS = Object.freeze([
  "UPSTASH_REDIS_REST_TOKEN",
  "KV_REST_API_TOKEN",
]);

const STORE_MODES = Object.freeze(["redis", "memory"]);

/**
 * Atomically increment a client's counter and make sure it has a TTL.
 *
 * Doing this in one Lua script avoids the race where two serverless
 * invocations both see a fresh counter and one overwrites the expiry.
 */
const INCREMENT_SCRIPT = `
local hits = redis.call("INCR", KEYS[1])
if hits == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
local ttl = redis.call("PTTL", KEYS[1])
if ttl < 0 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { hits, ttl }
`;

const firstConfiguredValue = (env, keys) => {
  for (const key of keys) {
    const value = env[key];

    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }

  return undefined;
};

const isProduction = (env) =>
  env.NODE_ENV === "production" || env.VERCEL_ENV === "production";

/**
 * Decide how rate-limit counters are stored.
 *
 * - Both Upstash REST values present: use the shared Redis store.
 * - `RATE_LIMIT_STORE=memory`: explicit single-instance opt-out.
 * - Nothing configured in development/test: fall back to the in-memory store.
 * - Nothing configured in production: throw instead of silently running with
 *   per-instance counters that are easy to bypass across serverless instances.
 * - Only one of the two Upstash values present: throw everywhere.
 */
const resolveRedisConfig = (env = process.env) => {
  const modeValue =
    typeof env.RATE_LIMIT_STORE === "string"
      ? env.RATE_LIMIT_STORE.trim().toLowerCase()
      : "";

  if (modeValue && !STORE_MODES.includes(modeValue)) {
    throw new Error(
      'RATE_LIMIT_STORE must be "redis" or "memory"'
    );
  }

  if (modeValue === "memory") {
    return null;
  }

  const url = firstConfiguredValue(env, UPSTASH_URL_KEYS);
  const token = firstConfiguredValue(env, UPSTASH_TOKEN_KEYS);

  if (url && token) {
    return { url, token };
  }

  if (url || token) {
    throw new Error(
      "Upstash Redis configuration is incomplete. Set both the REST URL and REST token."
    );
  }

  if (modeValue === "redis") {
    throw new Error(
      "RATE_LIMIT_STORE=redis requires Upstash REST URL and token environment variables."
    );
  }

  if (isProduction(env)) {
    throw new Error(
      "Rate limiting requires Upstash Redis in production. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or set RATE_LIMIT_STORE=memory only for a single-instance deployment."
    );
  }

  return null;
};

class UpstashRateLimitStore {
  constructor({ client, prefix }) {
    if (!client || typeof client !== "object") {
      throw new Error("An Upstash Redis client is required");
    }

    if (typeof prefix !== "string" || prefix.length === 0) {
      throw new Error("A non-empty Redis key prefix is required");
    }

    this.client = client;
    this.prefix = prefix;
    this.localKeys = false;
    this.windowMs = 15 * 60 * 1000;
  }

  init(options) {
    if (
      options &&
      typeof options.windowMs === "number" &&
      Number.isFinite(options.windowMs) &&
      options.windowMs > 0
    ) {
      this.windowMs = options.windowMs;
    }
  }

  keyFor(key) {
    return `${this.prefix}${key}`;
  }

  async increment(key) {
    const result = await this.client.eval(
      INCREMENT_SCRIPT,
      [this.keyFor(key)],
      [String(this.windowMs)]
    );

    const [totalHits, ttl] = Array.isArray(result)
      ? result
      : [0, this.windowMs];

    const hits = Number(totalHits);

    if (!Number.isFinite(hits)) {
      throw new Error("Upstash Redis returned an invalid hit count");
    }

    const ttlMs = Number(ttl);
    const resetTime = new Date(
      Date.now() +
        (Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : this.windowMs)
    );

    return { totalHits: hits, resetTime };
  }

  async decrement(key) {
    await this.client.decr(this.keyFor(key));
  }

  async resetKey(key) {
    await this.client.del(this.keyFor(key));
  }
}

const createRedisClient = ({ url, token }) => new Redis({ url, token });

/**
 * Build one store per limiter. express-rate-limit requires a distinct store
 * instance for every middleware, while the Redis client itself can be shared.
 */
const createRateLimitStores = ({
  prefixes,
  env = process.env,
  client,
} = {}) => {
  if (!Array.isArray(prefixes) || prefixes.length === 0) {
    throw new Error("At least one rate-limit key prefix is required");
  }

  if (client) {
    return prefixes.map(
      (prefix) => new UpstashRateLimitStore({ client, prefix })
    );
  }

  const config = resolveRedisConfig(env);

  if (!config) {
    return prefixes.map(() => undefined);
  }

  const redisClient = createRedisClient(config);

  return prefixes.map(
    (prefix) => new UpstashRateLimitStore({ client: redisClient, prefix })
  );
};

module.exports = {
  INCREMENT_SCRIPT,
  UpstashRateLimitStore,
  createRateLimitStores,
  createRedisClient,
  isProduction,
  resolveRedisConfig,
};
