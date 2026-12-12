const AUTH_COOKIE_NAME = "token";
const AUTH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Cookie options shared by login and logout.
 *
 * `sameSite: "lax"` is intentional: the storefront and API are expected to
 * live on the same registrable domain (for example shop.example.com and
 * api.example.com). Same-site deployments get CSRF protection for free and do
 * not need the weaker SameSite=None setting. See README for the cross-site
 * limitation.
 */
const buildAuthCookieOptions = ({
  nodeEnv = process.env.NODE_ENV,
} = {}) => ({
  httpOnly: true,
  secure: nodeEnv === "production",
  sameSite: "lax",
  path: "/",
  maxAge: AUTH_TOKEN_TTL_MS,
});

/**
 * clearCookie must receive the same attributes that were used when the cookie
 * was set, otherwise browsers keep the original cookie.
 */
const buildClearAuthCookieOptions = (options) => {
  const { maxAge, ...clearOptions } = buildAuthCookieOptions(options);

  return clearOptions;
};

module.exports = {
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TTL_MS,
  buildAuthCookieOptions,
  buildClearAuthCookieOptions,
};
