const MONGO_URI_PATTERN = /mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi;
const REDACTED_URI = "[redacted-mongodb-uri]";

/**
 * Remove MongoDB connection strings from a string.
 */
const redactMongoUri = (value) =>
  typeof value === "string"
    ? value.replace(MONGO_URI_PATTERN, REDACTED_URI)
    : value;

const assignRedacted = (target, key, value) => {
  try {
    target[key] = value;
  } catch {
    // Frozen or read-only error properties cannot be changed safely.
  }
};

/**
 * Recursively remove MongoDB connection strings from an error before it is
 * logged or returned in a response.
 *
 * Error messages and stacks are non-enumerable, so they are handled
 * explicitly. Driver errors may nest the original failure under `cause`,
 * `reason`, or `errors` (including AggregateError entries).
 */
const sanitizeError = (error, seen = new WeakSet()) => {
  if (typeof error === "string") {
    return redactMongoUri(error);
  }

  if (error === null || typeof error !== "object" || seen.has(error)) {
    return error;
  }

  seen.add(error);

  for (const key of ["message", "stack", "name"]) {
    if (typeof error[key] === "string") {
      assignRedacted(error, key, redactMongoUri(error[key]));
    }
  }

  for (const key of [
    "cause",
    "reason",
    "errors",
    "errorResponse",
    "originalError",
    "errmsg",
  ]) {
    const value = error[key];

    if (typeof value === "string") {
      assignRedacted(error, key, redactMongoUri(value));
    } else {
      sanitizeError(value, seen);
    }
  }

  // Sanitize remaining own enumerable values so generic console.error(error)
  // inspection cannot print a nested connection string.
  for (const key of Object.keys(error)) {
    const descriptor = Object.getOwnPropertyDescriptor(error, key);

    if (!descriptor || !("value" in descriptor)) {
      continue;
    }

    const value = descriptor.value;

    if (typeof value === "string") {
      assignRedacted(error, key, redactMongoUri(value));
    } else {
      sanitizeError(value, seen);
    }
  }

  return error;
};

module.exports = {
  REDACTED_URI,
  redactMongoUri,
  sanitizeError,
};
