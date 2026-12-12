const AppError = require("../utils/AppError");

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Reject state-changing requests that a browser reports as coming from an
 * origin outside the allowlist.
 *
 * The auth token is stored in a cookie. SameSite=Lax already stops cross-site
 * form/fetch POSTs from carrying that cookie in modern browsers, and this
 * Origin check is a second, independent layer that also covers clients or
 * topologies where SameSite alone is not sufficient.
 *
 * Requests without an Origin header are allowed. Browsers send Origin on
 * cross-origin mutating requests, while command-line tools and server-to-server
 * callers do not have an ambient browser cookie to abuse.
 */
const csrfProtection = ({ allowedOrigins }) => {
  const allowed = new Set(allowedOrigins);

  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) {
      return next();
    }

    const origin = req.get("origin");

    if (!origin) {
      return next();
    }

    if (allowed.has(origin)) {
      return next();
    }

    return next(
      new AppError("Request origin is not allowed", 403)
    );
  };
};

module.exports = { csrfProtection };
