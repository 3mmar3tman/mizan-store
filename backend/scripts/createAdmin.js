#!/usr/bin/env node

/**
 * One-time administrative account setup.
 *
 * Usage (never commit the values):
 *
 *   ADMIN_CONFIRM=yes \
 *   ADMIN_NAME="Store Owner" \
 *   ADMIN_EMAIL="owner@example.com" \
 *   ADMIN_PASSWORD="a-long-unique-password" \
 *   npm run create-admin
 *
 * The script requires an explicit confirmation flag so it cannot run by
 * accident. It creates the account when the email is new, or promotes an
 * existing account and resets its password when the email already exists.
 * Passwords are hashed with bcrypt and are never printed.
 */

require("dotenv").config({ quiet: true });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const User = require("../src/models/user.model");
const connectDB = require("../src/config/db");
const { registerSchema } = require("../src/utils/auth.validation");
const { redactMongoUri } = require("../src/utils/redactMongoUri");

const BCRYPT_ROUNDS = 12;
const CONFIRMATION_VALUE = "yes";

const AdminSetupError = class AdminSetupError extends Error {
  constructor(message) {
    super(message);
    this.name = "AdminSetupError";
  }
};

/**
 * Read and validate the operator-supplied values.
 *
 * Reuses the public registration schema so admin credentials follow exactly
 * the same name/email/password rules as customer accounts. The role is never
 * accepted from input; this script is the only place that assigns it.
 */
const readAdminInput = (env = process.env) => {
  const confirmation =
    typeof env.ADMIN_CONFIRM === "string"
      ? env.ADMIN_CONFIRM.trim().toLowerCase()
      : "";

  if (confirmation !== CONFIRMATION_VALUE) {
    throw new AdminSetupError(
      'Set ADMIN_CONFIRM=yes to confirm the administrative account change.'
    );
  }

  const result = registerSchema.safeParse({
    name: env.ADMIN_NAME,
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
  });

  if (!result.success) {
    const fields = result.error.issues
      .map((issue) => issue.path.join(".") || "input")
      .join(", ");

    throw new AdminSetupError(
      `Invalid admin credentials. Check: ${fields}.`
    );
  }

  return result.data;
};

/**
 * Create a new admin or promote/reset an existing account.
 *
 * Dependencies are injectable so the flow can be tested without MongoDB or
 * bcrypt. Only the email and the resulting role are ever logged.
 */
const run = async ({
  env = process.env,
  connect = connectDB,
  model = User,
  hash = bcrypt.hash,
  log = console.log,
} = {}) => {
  const { name, email, password } = readAdminInput(env);

  await connect();

  const hashedPassword = await hash(password, BCRYPT_ROUNDS);
  const existing = await model.findOne({ email });

  if (existing) {
    const wasAdmin = existing.role === "admin";

    existing.name = name;
    existing.role = "admin";
    existing.password = hashedPassword;
    existing.isVerified = true;

    await existing.save();

    log(
      wasAdmin
        ? `Admin account updated (password reset): ${email}`
        : `Existing account promoted to admin: ${email}`
    );

    return { action: wasAdmin ? "updated" : "promoted", email };
  }

  await model.create({
    name,
    email,
    password: hashedPassword,
    role: "admin",
    isVerified: true,
  });

  log(`Admin account created: ${email}`);

  return { action: "created", email };
};

const main = async () => {
  try {
    await run();
    console.log(
      "Done. The password was not printed; keep it in a password manager."
    );
  } catch (error) {
    console.error(
      "Admin setup failed:",
      redactMongoUri(error && error.message)
    );
    process.exitCode = 1;
  } finally {
    try {
      await mongoose.disconnect();
    } catch {
      // Nothing useful to do if the process is already exiting.
    }
  }
};

if (require.main === module) {
  main();
}

module.exports = {
  BCRYPT_ROUNDS,
  AdminSetupError,
  readAdminInput,
  run,
};
