const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const morgan = require("morgan");
const path = require("path");
const env = require("./config/env");
const apiRoutes = require("./routes");
const orderController = require("./controllers/order.controller");
const mongoSanitizeMiddleware = require("./middlewares/sanitize.middleware");
const { apiLimiter } = require("./middlewares/rateLimit.middleware");
const { notFoundHandler, errorHandler } = require("./middlewares/error.middleware");

const app = express();

// Security HTTP Headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

// CORS Configuration supporting Cookie-based + Bearer authentication
const allowedOrigins = env.CLIENT_URL.split(",").map((url) => url.trim());
if (env.NODE_ENV !== "production") {
  allowedOrigins.push("http://localhost:3000", "http://localhost:3002", "http://127.0.0.1:3000");
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Request Logging
if (env.NODE_ENV !== "test") {
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

// Body & Cookie Parsers (preserve rawBody for webhook HMAC verification)
const captureRawBody = (req, _res, buf) => {
  if (buf && buf.length) {
    req.rawBody = buf.toString("utf8");
  }
};
app.use(express.json({ limit: "1mb", verify: captureRawBody }));
app.use(
  express.urlencoded({ extended: true, limit: "1mb", verify: captureRawBody })
);
app.use(cookieParser());

// MongoDB NoSQL Query Injection Protection
app.use(mongoSanitizeMiddleware);

// Static Upload Serving
app.use("/uploads", express.static(path.resolve(__dirname, "../uploads")));

// Rynpp Payment Gateway Callback Endpoints (application/x-www-form-urlencoded)
app.post(
  ["/webhook", "/webhook.php", "/api/webhook", "/api/webhook.php"],
  orderController.rynppWebhook
);

// Rate Limiting & API v1 Routes
app.use("/api/v1", apiLimiter, apiRoutes);

// 404 & Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
