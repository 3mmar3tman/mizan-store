const mongoose = require("mongoose");

const connectDB = require("../config/db");
const AppError = require("../utils/AppError");
const { redactMongoUri } = require("../utils/redactMongoUri");

/**
 * Ensure database-backed routes have a live MongoDB connection.
 *
 * Runs before data-backed routers so a cold serverless invocation waits for
 * the cached connection instead of executing queries against a disconnected
 * driver. Failures are converted to a controlled 503 response.
 */
const ensureDB = async (req, res, next) => {
  try {
    await connectDB();

    if (mongoose.connection.readyState !== 1) {
      throw new Error("MongoDB connection is not ready");
    }

    return next();
  } catch (error) {
    console.error(
      "Database unavailable:",
      redactMongoUri(error && error.message)
    );

    return next(
      new AppError(
        "Database unavailable. Please try again later.",
        503
      )
    );
  }
};

module.exports = ensureDB;
