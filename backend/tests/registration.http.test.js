const test = require("node:test");
const assert = require("node:assert/strict");

const express = require("express");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcryptjs");

const User = require("../src/models/user.model");
const Cart = require("../src/models/cart.model");
const authRoutes = require("../src/routes/auth.routes");
const cartRoutes = require("../src/routes/cart.routes");
const errorHandler = require("../src/middlewares/error.middleware");

const withApp = async (run) => {
  const app = express();

  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/auth", authRoutes);
  app.use("/api/cart", cartRoutes);
  app.use(errorHandler);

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

const applyPatches = (patches) => {
  const restores = [];

  for (const [target, methods] of Object.entries(patches)) {
    const source =
      target === "user" ? User : target === "cart" ? Cart : bcrypt;

    for (const [method, value] of Object.entries(methods)) {
      const original = source[method];

      source[method] = value;
      restores.push(() => {
        source[method] = original;
      });
    }
  }

  return () => {
    for (const restore of restores.reverse()) {
      restore();
    }
  };
};

const postJson = (url, body, headers = {}) =>
  fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });

test("POST /api/auth/register creates a customer and ignores role:admin", async () => {
  let createdPayload;

  const restore = applyPatches({
    user: {
      findOne: async () => null,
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
      hash: async () => "hashed-password",
    },
  });

  try {
    await withApp(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/api/auth/register`, {
        name: "  Sara  ",
        email: "  Sara@Example.COM ",
        password: "secret123",
        role: "admin",
      });
      const body = await response.json();

      assert.equal(response.status, 201);
      assert.equal(body.success, true);
      assert.equal(body.user.role, "customer");
      assert.equal(body.user.password, undefined);
      assert.equal(createdPayload.role, undefined);
      assert.equal(createdPayload.email, "sara@example.com");
      assert.equal(createdPayload.name, "Sara");
      assert.equal(createdPayload.password, "hashed-password");

      // Registration is not an automatic login.
      assert.deepEqual(response.headers.getSetCookie(), []);
    });
  } finally {
    restore();
  }
});

test("POST /api/auth/register returns 409 for a duplicate email", async () => {
  const restore = applyPatches({
    user: {
      findOne: async () => ({ email: "sara@example.com" }),
      create: async () => {
        throw new Error("User.create must not run for a duplicate email");
      },
    },
  });

  try {
    await withApp(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/api/auth/register`, {
        name: "Sara",
        email: "SARA@Example.COM",
        password: "secret123",
      });
      const body = await response.json();

      assert.equal(response.status, 409);
      assert.equal(body.success, false);
      assert.match(body.message, /already exists/i);
    });
  } finally {
    restore();
  }
});

test("POST /api/auth/register returns 400 for invalid input", async () => {
  const restore = applyPatches({
    user: {
      findOne: async () => {
        throw new Error("Database must not be queried for invalid input");
      },
      create: async () => {
        throw new Error("Database must not be written for invalid input");
      },
    },
  });

  try {
    await withApp(async (baseUrl) => {
      const response = await postJson(`${baseUrl}/api/auth/register`, {
        name: "A",
        email: "not-an-email",
        password: "short",
      });
      const body = await response.json();

      assert.equal(response.status, 400);
      assert.equal(body.success, false);
      assert.deepEqual(
        body.errors.map((error) => error.field).sort(),
        ["email", "name", "password"]
      );
    });
  } finally {
    restore();
  }
});

test("customer login sets an httpOnly cookie and unlocks the protected cart", async () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "test-secret";

  const user = {
    _id: "user-1",
    name: "Sara",
    email: "sara@example.com",
    role: "customer",
    password: "hashed-password",
  };

  const restore = applyPatches({
    user: {
      findOne: () => ({
        select: async () => user,
      }),
      findById: async () => user,
    },
    bcrypt: {
      compare: async () => true,
    },
    cart: {
      findOne: () => ({
        populate: async () => null,
      }),
    },
  });

  try {
    await withApp(async (baseUrl) => {
      const loginResponse = await postJson(`${baseUrl}/api/auth/login`, {
        email: "Sara@Example.COM",
        password: "secret123",
      });
      const loginBody = await loginResponse.json();

      assert.equal(loginResponse.status, 200);
      assert.equal(loginBody.user.role, "customer");

      const setCookies = loginResponse.headers.getSetCookie();

      assert.equal(setCookies.length, 1);
      assert.match(setCookies[0], /^token=/);
      assert.match(setCookies[0], /HttpOnly/i);

      const cookie = setCookies[0].split(";")[0];

      const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: cookie },
      });
      const meBody = await meResponse.json();

      assert.equal(meResponse.status, 200);
      assert.equal(meBody.user.role, "customer");

      const cartResponse = await fetch(`${baseUrl}/api/cart`, {
        headers: { Cookie: cookie },
      });
      const cartBody = await cartResponse.json();

      assert.equal(cartResponse.status, 200);
      assert.deepEqual(cartBody.cart.items, []);
      assert.equal(cartBody.cart.totalItems, 0);
    });
  } finally {
    restore();

    if (previousSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousSecret;
    }
  }
});
