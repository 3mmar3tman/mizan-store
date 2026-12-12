const DEFAULT_CLIENT_ORIGIN = "http://localhost:3000";

/**
 * Normalize a configured frontend origin to the exact value browsers send in
 * the `Origin` header.
 *
 * A trailing slash is tolerated because it is a common environment-variable
 * mistake, but paths, credentials, queries, hashes, and wildcards are rejected
 * so a typo cannot silently allow a different origin.
 */
const normalizeOrigin = (value) => {
  if (typeof value !== "string") {
    throw new Error("CLIENT_URL origins must be strings");
  }

  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error("CLIENT_URL must not contain empty origins");
  }

  if (trimmed.includes("*")) {
    throw new Error(
      "CLIENT_URL must list exact origins and must not contain wildcards"
    );
  }

  let url;

  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`CLIENT_URL contains an invalid origin: ${trimmed}`);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(
      `CLIENT_URL origins must use http or https: ${trimmed}`
    );
  }

  if (url.username || url.password) {
    throw new Error(
      `CLIENT_URL origins must not contain credentials: ${trimmed}`
    );
  }

  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error(
      `CLIENT_URL origins must not contain a path, query, or hash: ${trimmed}`
    );
  }

  return url.origin;
};

/**
 * Resolve the exact list of allowed browser origins.
 *
 * `CLIENT_URL` may contain a single origin or a comma-separated list so the
 * API can accept both the storefront and admin origins when they differ.
 */
const resolveAllowedOrigins = (value = process.env.CLIENT_URL) => {
  if (value === undefined || value === null || String(value).trim() === "") {
    return [DEFAULT_CLIENT_ORIGIN];
  }

  const origins = String(value)
    .split(",")
    .map(normalizeOrigin);

  return [...new Set(origins)];
};

module.exports = {
  DEFAULT_CLIENT_ORIGIN,
  normalizeOrigin,
  resolveAllowedOrigins,
};
