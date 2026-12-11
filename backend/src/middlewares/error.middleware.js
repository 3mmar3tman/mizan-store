
const { inspect } = require("node:util");

const AppError = require("../utils/AppError");
const {
  redactMongoUri,
  sanitizeError,
} = require("../utils/redactMongoUri");

const errorHandler = (err, req, res, next) => {
  // Sanitize before classification, logging, or building the response.
  let error = sanitizeError(err);

  // 1. Handle MongoDB Invalid ObjectId
  if (error.name === "CastError") {
    error = new AppError("Invalid ID format", 400);
  }

  // 2. Handle Duplicate MongoDB Fields
  if (error.code === 11000) {
    const field = Object.keys(error.keyValue || {})[0];
    error = new AppError(
      `${field || "Field"} already exists`,
      409
    );
  }

  // 3. Handle Multer Upload Errors
  if (error.name === "MulterError") {
    const multerMessages = {
      LIMIT_FILE_SIZE: "Each image must be 5 MB or smaller",
      LIMIT_FILE_COUNT: "You can upload up to 5 images",
      LIMIT_UNEXPECTED_FILE:
        "Too many images or invalid image field",
      LIMIT_PART_COUNT: "Too many form parts",
      LIMIT_FIELD_KEY: "Image field name is too long",
      LIMIT_FIELD_VALUE: "Image field value is too long",
      LIMIT_FIELD_COUNT: "Too many form fields",
    };

    error = new AppError(
      multerMessages[error.code] || "Invalid image upload",
      400
    );
  }

  // 4. Handle Mongoose Validation Errors
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map(
      (item) => item.message
    );

    error = new AppError(messages.join(", "), 400);
  }

  // 5. Handle MongoDB Connectivity Errors
  if (
    error.name === "MongooseServerSelectionError" ||
    error.name === "MongoNetworkError" ||
    error.name === "MongoServerSelectionError" ||
    error.name === "MongoNotConnectedError" ||
    error.name === "MongoServerClosedError" ||
    /client must be connected|connection .* closed|server selection timed out/i.test(
      error.message || ""
    )
  ) {
    error = new AppError(
      "Database unavailable. Please try again later.",
      503
    );
  }

  // 6. Handle Invalid JWT
  if (error.name === "JsonWebTokenError") {
    error = new AppError("Invalid token", 401);
  }

  // 7. Handle Expired JWT
  if (error.name === "TokenExpiredError") {
    error = new AppError("Token expired", 401);
  }

  // 8. Default Error Status
  const statusCode = error.statusCode || 500;
  const status = error.status || "error";

  // 9. Log unexpected errors
  if (!error.isOperational) {
    // Redact at the output boundary as well as during sanitization, so a
    // frozen/read-only error property cannot leak a connection string.
    console.error(redactMongoUri(inspect(error, { depth: null })));
  }

  // 10. Send Error Response
  res.status(statusCode).json({
    success: false,
    status,
    message: redactMongoUri(
      error.isOperational || process.env.NODE_ENV !== "production"
        ? error.message
        : "Something went wrong"
    ),
    ...(process.env.NODE_ENV !== "production" && {
      stack: redactMongoUri(error.stack),
    }),
  });
};

module.exports = errorHandler;
