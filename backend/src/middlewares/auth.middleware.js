
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const AppError = require("../utils/AppError");

const protect = async (req, res, next) => {
  try {
    // 1. Check JWT_SECRET
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    // 2. Get token from Cookie
    const token = req.cookies?.token;

    if (!token) {
      throw new AppError("You are not logged in", 401);
    }

    // 3. Verify JWT using HS256
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        algorithms: ["HS256"],
      }
    );

    // 4. Validate token payload
    if (!decoded || typeof decoded !== "object" || !decoded.id) {
      throw new AppError("Invalid token payload", 401);
    }

    // 5. Find user
    const user = await User.findById(decoded.id);

    if (!user) {
      throw new AppError("User no longer exists", 401);
    }

    // 6. Attach user to request
    req.user = user;

    return next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "NotBeforeError"
    ) {
      return next(new AppError("Invalid or expired token", 401));
    }

    return next(error);
  }
};

module.exports = { protect };
