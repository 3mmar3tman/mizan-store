const test = require("node:test");
const assert = require("node:assert/strict");

const app = require("../src/app");
const {
  DEFAULT_CLIENT_ORIGIN,
  normalizeOrigin,
  resolveAllowedOrigins,
} = require("../src/config/cors");
const {
  AUTH_COOKIE_NAME,
  AUTH_TOKEN_TTL_MS,
  buildAuthCookieOptions,
  buildClearAuthCookieOptions,
} = require("../src/config/authCookie");
const {
  csrfProtection,
} = require("../src/middlewares/csrf.middleware");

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

const makeRequest = ({ method, origin }) => ({
  method,
  get(name) {
    return name.toLowerCase() === "origin" ? origin : undefined;
  },
});

const runCsrf = (middleware, request) => {
  let result;

  middleware(request, {}, (error) => {
    result = error;
  });

  return result;
};

test("resolves the default and multiple exact origins", () => {
  assert.deepEqual(resolveAllowedOrigins(undefined), [
    DEFAULT_CLIENT_ORIGIN,
  ]);
  assert.deepEqual(resolveAllowedOrigins("  "), [
    DEFAULT_CLIENT_ORIGIN,
  ]);
  assert.deepEqual(
    resolveAllowedOrigins(
      "https://shop.example.com, https://admin.example.com/"
    ),
    [
      "https://shop.example.com",
      "https://admin.example.com",
    ]
  );
  assert.deepEqual(
    resolveAllowedOrigins(
      "https://shop.example.com,https://shop.example.com"
    ),
    ["https://shop.example.com"]
  );
});

test("rejects unsafe or inexact origin configuration", () => {
  assert.throws(
    () => normalizeOrigin("https://*.example.com"),
    /must not contain wildcards/
  );
  assert.throws(
    () => normalizeOrigin("https://shop.example.com/store"),
    /must not contain a path/
  );
  assert.throws(
    () => normalizeOrigin("https://user:pass@shop.example.com"),
    /must not contain credentials/
  );
  assert.throws(
    () => normalizeOrigin("ftp://shop.example.com"),
    /must use http or https/
  );
  assert.throws(
    () => resolveAllowedOrigins("https://shop.example.com,,https://admin.example.com"),
    /must not contain empty origins/
  );
});

test("CSRF protection rejects cross-origin mutations", () => {
  const middleware = csrfProtection({
    allowedOrigins: ["https://shop.example.com"],
  });

  assert.equal(
    runCsrf(
      middleware,
      makeRequest({ method: "POST", origin: "https://evil.example" })
    )?.statusCode,
    403
  );

  assert.equal(
    runCsrf(
      middleware,
      makeRequest({ method: "DELETE", origin: "null" })
    )?.statusCode,
    403
  );

  assert.equal(
    runCsrf(
      middleware,
      makeRequest({
        method: "POST",
        origin: "https://shop.example.com",
      })
    ),
    undefined
  );

  // Non-browser callers do not carry an ambient browser cookie.
  assert.equal(
    runCsrf(middleware, makeRequest({ method: "POST", origin: undefined })),
    undefined
  );

  // Safe methods are not state-changing.
  assert.equal(
    runCsrf(
      middleware,
      makeRequest({ method: "GET", origin: "https://evil.example" })
    ),
    undefined
  );
});

test("auth cookies are httpOnly, lax, and expire with the JWT", () => {
  const production = buildAuthCookieOptions({
    nodeEnv: "production",
  });
  const development = buildAuthCookieOptions({
    nodeEnv: "development",
  });
  const clear = buildClearAuthCookieOptions({
    nodeEnv: "production",
  });

  assert.equal(AUTH_COOKIE_NAME, "token");
  assert.equal(AUTH_TOKEN_TTL_MS, 7 * 24 * 60 * 60 * 1000);

  assert.equal(production.httpOnly, true);
  assert.equal(production.secure, true);
  assert.equal(production.sameSite, "lax");
  assert.equal(production.path, "/");
  assert.equal(production.maxAge, AUTH_TOKEN_TTL_MS);
  assert.equal(production.maxAge, 7 * 24 * 60 * 60 * 1000);

  assert.equal(development.secure, false);

  assert.equal(clear.httpOnly, true);
  assert.equal(clear.secure, true);
  assert.equal(clear.sameSite, "lax");
  assert.equal(clear.path, "/");
  assert.equal("maxAge" in clear, false);
});

test("CORS accepts the configured origin and rejects lookalikes", async () => {
  await withServer(async (baseUrl) => {
    const allowed = await fetch(`${baseUrl}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: DEFAULT_CLIENT_ORIGIN,
        "Access-Control-Request-Method": "GET",
      },
    });

    assert.equal(allowed.status, 204);
    assert.equal(
      allowed.headers.get("access-control-allow-origin"),
      DEFAULT_CLIENT_ORIGIN
    );
    assert.equal(
      allowed.headers.get("access-control-allow-credentials"),
      "true"
    );

    const lookalike = await fetch(`${baseUrl}/api/health`, {
      method: "OPTIONS",
      headers: {
        Origin: `${DEFAULT_CLIENT_ORIGIN}.evil.example`,
        "Access-Control-Request-Method": "GET",
      },
    });

    assert.equal(lookalike.status, 403);
    assert.equal(
      lookalike.headers.get("access-control-allow-origin"),
      null
    );
  });
});

test("logout clears the cookie and is blocked for cross-origin requests", async () => {
  await withServer(async (baseUrl) => {
    const blocked = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });

    assert.equal(blocked.status, 403);

    const response = await fetch(`${baseUrl}/api/auth/logout`, {
      method: "POST",
      headers: { Origin: DEFAULT_CLIENT_ORIGIN },
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);

    const setCookie = response.headers.getSetCookie();

    assert.equal(setCookie.length, 1);
    assert.match(setCookie[0], /^token=;/);
    assert.match(setCookie[0], /HttpOnly/i);
    assert.match(setCookie[0], /Path=\//i);
    assert.match(setCookie[0], /Expires=Thu, 01 Jan 1970/i);
  });
});
