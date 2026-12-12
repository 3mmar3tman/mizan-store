const test = require("node:test");
const assert = require("node:assert/strict");

const {
  BCRYPT_ROUNDS,
  AdminSetupError,
  readAdminInput,
  run,
} = require("../scripts/createAdmin");

const validEnv = {
  ADMIN_CONFIRM: "yes",
  ADMIN_NAME: "  Store Owner  ",
  ADMIN_EMAIL: "  OWNER@Example.COM ",
  ADMIN_PASSWORD: "a-long-unique-password",
};

test("admin setup requires an explicit confirmation flag", () => {
  assert.throws(
    () => readAdminInput({ ...validEnv, ADMIN_CONFIRM: "" }),
    (error) => {
      assert.ok(error instanceof AdminSetupError);
      assert.match(error.message, /ADMIN_CONFIRM=yes/);
      return true;
    }
  );

  assert.throws(
    () => readAdminInput({ ...validEnv, ADMIN_CONFIRM: "true" }),
    /ADMIN_CONFIRM=yes/
  );
});

test("admin setup normalizes credentials with registration rules", () => {
  assert.deepEqual(readAdminInput(validEnv), {
    name: "Store Owner",
    email: "owner@example.com",
    password: "a-long-unique-password",
  });

  assert.throws(
    () =>
      readAdminInput({
        ...validEnv,
        ADMIN_EMAIL: "not-an-email",
      }),
    /Invalid admin credentials.*email/
  );

  assert.throws(
    () =>
      readAdminInput({
        ...validEnv,
        ADMIN_PASSWORD: "short",
      }),
    /Invalid admin credentials.*password/
  );
});

test("creates a new admin with a hashed password and does not log it", async () => {
  let created;
  let connected = 0;
  const logs = [];
  const password = "a-long-unique-password";

  const result = await run({
    env: validEnv,
    connect: async () => {
      connected += 1;
    },
    model: {
      findOne: async (query) => {
        assert.deepEqual(query, { email: "owner@example.com" });
        return null;
      },
      create: async (payload) => {
        created = payload;
        return payload;
      },
    },
    hash: async (value, rounds) => {
      assert.equal(value, password);
      assert.equal(rounds, BCRYPT_ROUNDS);
      return "hashed-password";
    },
    log: (message) => logs.push(message),
  });

  assert.equal(connected, 1);
  assert.deepEqual(result, {
    action: "created",
    email: "owner@example.com",
  });
  assert.deepEqual(created, {
    name: "Store Owner",
    email: "owner@example.com",
    password: "hashed-password",
    role: "admin",
    isVerified: true,
  });
  assert.equal(logs.length, 1);
  assert.match(logs[0], /Admin account created: owner@example.com/);
  assert.ok(!logs.join(" ").includes(password));
});

test("promotes an existing customer and resets the password", async () => {
  const existing = {
    name: "Old Name",
    role: "customer",
    isVerified: false,
    password: "old-hash",
    async save() {
      this.saved = true;
    },
  };
  const logs = [];

  const result = await run({
    env: validEnv,
    connect: async () => {},
    model: {
      findOne: async () => existing,
      create: async () => {
        throw new Error("create must not run for an existing account");
      },
    },
    hash: async () => "new-hash",
    log: (message) => logs.push(message),
  });

  assert.deepEqual(result, {
    action: "promoted",
    email: "owner@example.com",
  });
  assert.equal(existing.role, "admin");
  assert.equal(existing.password, "new-hash");
  assert.equal(existing.isVerified, true);
  assert.equal(existing.saved, true);
  assert.match(logs[0], /promoted to admin/);
  assert.ok(!logs[0].includes("new-hash"));
});

test("updates an existing admin without creating a duplicate", async () => {
  const existing = {
    name: "Old Name",
    role: "admin",
    isVerified: true,
    password: "old-hash",
    async save() {
      this.saved = true;
    },
  };
  const logs = [];

  const result = await run({
    env: validEnv,
    connect: async () => {},
    model: {
      findOne: async () => existing,
      create: async () => {
        throw new Error("create must not run for an existing admin");
      },
    },
    hash: async () => "new-hash",
    log: (message) => logs.push(message),
  });

  assert.equal(result.action, "updated");
  assert.equal(existing.role, "admin");
  assert.equal(existing.password, "new-hash");
  assert.equal(existing.saved, true);
  assert.match(logs[0], /password reset/);
});
