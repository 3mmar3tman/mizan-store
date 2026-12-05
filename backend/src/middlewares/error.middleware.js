
const AppError = require("../utils/AppError");

const errorHandler = (err, req, res, next) => {
  let error = err;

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

  // 3. Handle Mongoose Validation Errors
  if (error.name === "ValidationError") {
    const messages = Object.values(error.errors).map(
      (item) => item.message
    );

    error = new AppError(messages.join(", "), 400);
  }

  // 4. Handle Invalid JWT
  if (error.name === "JsonWebTokenError") {
    error = new AppError("Invalid token", 401);
  }

  // 5. Handle Expired JWT
  if (error.name === "TokenExpiredError") {
    error = new AppError("Token expired", 401);
  }

  // 6. Default Error Status
  const statusCode = error.statusCode || 500;
  const status = error.status || "error";

  // 7. Log unexpected errors
  if (!error.isOperational) {
    console.error(error);
  }

  // 8. Send Error Response
  res.status(statusCode).json({
    success: false,
    status,
    message:
      error.isOperational || process.env.NODE_ENV !== "production"
        ? error.message
        : "Something went wrong",
    ...(process.env.NODE_ENV !== "production" && {
      stack: error.stack,
    }),
  });
};

module.exports = errorHandler;
