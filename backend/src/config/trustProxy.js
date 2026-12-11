const DEFAULT_PRODUCTION_TRUST_PROXY = 1;
const DECIMAL_INTEGER_PATTERN = /^\d+$/;

const invalidTrustProxy = () => {
  throw new Error(
    "TRUST_PROXY must be a non-negative integer hop count"
  );
};

/**
 * Resolve Express's "trust proxy" setting from a numeric hop count.
 *
 * Vercel (and most managed hosts) place a single proxy in front of the app.
 * Never return `true`: trusting every proxy lets clients spoof
 * X-Forwarded-For and bypass IP-based rate limiting.
 *
 * Only raw decimal integer strings are accepted. Hexadecimal, exponential,
 * fractional, and signed values are rejected. Surrounding whitespace is
 * trimmed so a dashboard-provided `" 2 "` still works, but whitespace-only
 * values are rejected rather than treated as the default.
 */
const resolveTrustProxy = (
  value = process.env.TRUST_PROXY,
  nodeEnv = process.env.NODE_ENV,
  vercel = process.env.VERCEL
) => {
  if (value === undefined || value === null || value === "") {
    const isProduction = nodeEnv === "production" || vercel === "1";

    return isProduction ? DEFAULT_PRODUCTION_TRUST_PROXY : false;
  }

  if (typeof value === "boolean") {
    if (value) {
      throw new Error(
        'TRUST_PROXY must be a numeric hop count, not "true"'
      );
    }

    return false;
  }

  if (typeof value === "number") {
    if (!Number.isSafeInteger(value) || value < 0) {
      invalidTrustProxy();
    }

    return value;
  }

  if (typeof value !== "string") {
    invalidTrustProxy();
  }

  const normalized = value.trim();

  if (normalized === "true") {
    throw new Error(
      'TRUST_PROXY must be a numeric hop count, not "true"'
    );
  }

  if (normalized === "false") {
    return false;
  }

  // An explicitly provided value that is empty after trimming must not
  // silently fall back to the production default.
  if (normalized === "" || !DECIMAL_INTEGER_PATTERN.test(normalized)) {
    invalidTrustProxy();
  }

  const hops = Number(normalized);

  if (!Number.isSafeInteger(hops) || hops < 0) {
    invalidTrustProxy();
  }

  return hops;
};

module.exports = {
  DEFAULT_PRODUCTION_TRUST_PROXY,
  resolveTrustProxy,
};
