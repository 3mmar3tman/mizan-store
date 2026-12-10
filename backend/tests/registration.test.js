const test = require("node:test");
const assert = require("node:assert/strict");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../src/models/user.model");
const AppError = require("../src/utils/AppError");
const {
  registerSchema,
  loginSchema,
} = require("../src/utils/auth.validation");
const {
  register,
  login,
} = require("../src/controllers/auth.controller");

const makeRes = () => ({
  statusCode: null,
  body: null,
  cookies: [],
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  cookie(name, value, options) {
    this.cookies.push({ name, value, options });
    return this;
  },
});

const withMocks = async (mocks, run) => {
  const originals = {};

  for (const [target, methods] of Object.entries(mocks)) {
    const source = target === "user" ? User : target === "bcrypt" ? bcrypt : jwt;

    originals[target] = originals[target] || {};

    for (const [method, replacement] of Object.entries(methods)) {
      originals[target][method] = source[method];
      source[method] = replacement;
    }
  }

  try {
    return await run();
  } finally {
    for (const [target, methods] of Object.entries(originals)) {
      const source =
        target === "user" ? User : target === "bcrypt" ? bcrypt : jwt;

      for (const [method, original] of Object.entries(methods)) {
        source[method] = original;
      }
    }
  }
};

test("register schema normalizes input and strips client-supplied roles", () => {
  const result = registerSchema.safeParse({
    name: "  Sara  ",
    email: "  Sara@Example.COM ",
    password: "secret123",
    role: "admin",
  });

  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    name: "Sara",
    email: "sara@example.com",
    password: "secret123",
  });
  assert.equal("role" in result.data, false);
});

test("register schema enforces the backend name and password bounds", () => {
  const valid = {
    name: "Sara",
    email: "sara@example.com",
    password: "secret123",
  };

  assert.equal(registerSchema.safeParse(valid).success, true);
  assert.equal(
    registerSchema.safeParse({ ...valid, name: "S" }).success,
    false
  );
  assert.equal(
    registerSchema.safeParse({ ...valid, name: "x".repeat(51) }).success,
    false
  );
  assert.equal(
    registerSchema.safeParse({ ...valid, password: "1234567" }).success,
    false
  );
  assert.equal(
    registerSchema.safeParse({ ...valid, password: "x".repeat(73) }).success,
    false
  );
});

test("login schema normalizes the email used for lookups", () => {
  const result = loginSchema.safeParse({
    email: "  Admin@Example.COM ",
    password: "secret123",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, "admin@example.com");
});

test("registration always creates a customer and never accepts a role", async () => {
  let createdPayload;
  let lookupQuery;

  await withMocks(
    {
      user: {
        findOne: async (query) => {
          lookupQuery = query;
          return null;
        },
        create: async (payload) => {
          createdPayload = payload;
          return {
            _id: "user-1",
            ...payload,
            role: "customer",
          };
        },
      },
      bcrypt: {
        hash: async (password, rounds) => {
          assert.equal(password, "secret123");
          assert.equal(rounds, 12);
          return "hashed-password";
        },
      },
    },
    async () => {
      const req = {
        body: {
          name: "  Sara  ",
          email: "  Sara@Example.COM ",
          password: "secret123",
          role: "admin",
        },
      };
      const res = makeRes();
      let nextError;

      await register(req, res, (error) => {
        nextError = error;
      });

      assert.equal(nextError, undefined);
      assert.equal(res.statusCode, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.user.role, "customer");
      assert.equal(res.body.user.password, undefined);
      assert.equal(res.body.message, "User registered successfully");

      assert.deepEqual(lookupQuery, { email: "sara@example.com" });
      assert.deepEqual(createdPayload, {
        name: "Sara",
        email: "sara@example.com",
        password: "hashed-password",
      });
      assert.equal("role" in createdPayload, false);

      // Registration does not automatically sign the user in.
      assert.deepEqual(res.cookies, []);
    }
  );
});

test("registration rejects a duplicate email with 409", async () => {
  await withMocks(
    {
      user: {
        findOne: async (query) => {
          assert.deepEqual(query, { email: "sara@example.com" });
          return { email: "sara@example.com" };
        },
        create: async () => {
          throw new Error("User.create must not run for a duplicate email");
        },
      },
    },
    async () => {
      const req = {
        body: {
          name: "Sara",
          email: "SARA@example.com",
          password: "secret123",
        },
      };
      const res = makeRes();
      let nextError;

      await register(req, res, (error) => {
        nextError = error;
      });

      assert.equal(res.body, null);
      assert.ok(nextError instanceof AppError);
      assert.equal(nextError.statusCode, 409);
      assert.match(nextError.message, /already exists/i);
    }
  );
});

test("registration rejects invalid input before touching the database", async () => {
  await withMocks(
    {
      user: {
        findOne: async () => {
          throw new Error("Database must not be queried for invalid input");
        },
        create: async () => {
          throw new Error("Database must not be written for invalid input");
        },
      },
    },
    async () => {
      const req = {
        body: {
          name: "A",
          email: "not-an-email",
          password: "short",
        },
      };
      const res = makeRes();
      let nextError;

      await register(req, res, (error) => {
        nextError = error;
      });

      assert.equal(nextError, undefined);
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.success, false);

      const fields = res.body.errors
        .map((error) => error.field)
        .sort();

      assert.deepEqual(fields, ["email", "name", "password"]);
    }
  );
});

test("customer login issues an httpOnly cookie with a customer token", async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";

  const user = {
    _id: "user-1",
    name: "Sara",
    email: "sara@example.com",
    role: "customer",
    password: "hashed-password",
  };

  let signedPayload;

  try {
    await withMocks(
      {
        user: {
          findOne: (query) => {
            assert.deepEqual(query, { email: "sara@example.com" });
            return { select: async () => user };
          },
        },
        bcrypt: {
          compare: async (password, hash) => {
            assert.equal(password, "secret123");
            assert.equal(hash, "hashed-password");
            return true;
          },
        },
        jwt: {
          sign: (payload) => {
            signedPayload = payload;
            return "signed-token";
          },
        },
      },
      async () => {
        const req = {
          body: {
            email: "Sara@Example.COM",
            password: "secret123",
          },
        };
        const res = makeRes();
        let nextError;

        await login(req, res, (error) => {
          nextError = error;
        });

        assert.equal(nextError, undefined);
        assert.equal(res.statusCode, 200);
        assert.equal(res.body.user.role, "customer");
        assert.equal(res.body.user.password, undefined);
        assert.deepEqual(signedPayload, {
          id: "user-1",
          role: "customer",
        });

        assert.equal(res.cookies.length, 1);
        assert.equal(res.cookies[0].name, "token");
        assert.equal(res.cookies[0].value, "signed-token");
        assert.equal(res.cookies[0].options.httpOnly, true);
        assert.equal(res.cookies[0].options.path, "/");
      }
    );
  } finally {
    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});
