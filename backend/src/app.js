const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");

const errorHandler = require("./middlewares/error.middleware");
const ensureDB = require("./middlewares/db.middleware");
const { csrfProtection } = require("./middlewares/csrf.middleware");
const { resolveTrustProxy } = require("./config/trustProxy");
const { resolveAllowedOrigins } = require("./config/cors");
const AppError = require("./utils/AppError");
const authRoutes = require("./routes/auth.routes");
const authLogoutRoutes = require("./routes/authLogout.routes");
const productRoutes = require("./routes/product.routes");
const cartRoutes = require("./routes/cart.routes");
const orderRoutes = require("./routes/order.routes");
const customerRoutes = require("./routes/customer.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const settingsRoutes = require("./routes/settings.routes");
const {
  apiLimiter,
  authLimiter,
} = require("./middlewares/rateLimit.middleware");

const app = express();

// Proxy trust must be configured before rate limiters read req.ip.
app.set("trust proxy", resolveTrustProxy());

// Middlewares

app.use(helmet());

const allowedOrigins = resolveAllowedOrigins();

console.log("[CORS DEBUG]", {
  clientUrl: process.env.CLIENT_URL,
  allowedOrigins,
});

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g. Postman)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(
        new AppError("Origin is not allowed by CORS", 403)
      );
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());

// Origin-based CSRF protection for cookie-authenticated mutations.
app.use(csrfProtection({ allowedOrigins }));

// Rate Limiting
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// Database-backed routes wait for a live connection before running.
app.use("/api/auth", authLogoutRoutes);
app.use("/api/auth", ensureDB, authRoutes);
app.use("/api/products", ensureDB, productRoutes);
app.use("/api/cart", ensureDB, cartRoutes);
app.use("/api/orders", ensureDB, orderRoutes);
app.use("/api/customers", ensureDB, customerRoutes);
app.use("/api/dashboard", ensureDB, dashboardRoutes);
app.use("/api/settings", ensureDB, settingsRoutes);

// Health Check
app.get("/api/health", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.status(200).json({
    success: true,
    message: "MIZAN API is running!",
  });
});

// Database Readiness Check
app.get("/api/health/ready", ensureDB, (req, res) => {
  res.set("Cache-Control", "no-store");
  res.status(200).json({
    success: true,
    message: "MIZAN API is ready!",
    database: "connected",
  });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
