const rateLimit = require("express-rate-limit");

const { createRateLimitStores } = require("../config/rateLimitStore");

const WINDOW_MS = 15 * 60 * 1000;

const [apiStore, authStore] = createRateLimitStores({
  prefixes: [
    "mizan:ratelimit:api:",
    "mizan:ratelimit:auth:",
  ],
});

// General API Rate Limiter
const apiLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  // A Redis failure must not silently disable limiting. Express-rate-limit
  // fails closed by default; keep it explicit so a future edit cannot relax it.
  passOnStoreError: false,
  ...(apiStore ? { store: apiStore } : {}),
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Authentication Rate Limiter
const authLimiter = rateLimit({
  windowMs: WINDOW_MS,
  limit: process.env.NODE_ENV === "development" ? 50 : 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  passOnStoreError: false,
  ...(authStore ? { store: authStore } : {}),
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later.",
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
};
