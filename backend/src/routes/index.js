const express = require("express");
const mongoose = require("mongoose");
const authRoutes = require("./auth.routes");
const orderRoutes = require("./order.routes");
const bankRoutes = require("./bank.routes");
const withdrawalRoutes = require("./withdrawal.routes");
const walletRoutes = require("./wallet.routes");
const bonusRoutes = require("./bonus.routes");
const teamRoutes = require("./team.routes");
const contentRoutes = require("./content.routes");
const adminRoutes = require("./admin.routes");
const { sendSuccess } = require("../utils/ApiResponse");

const router = express.Router();

router.get("/health", (_req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  const dbState = states[mongoose.connection.readyState] || "unknown";
  return sendSuccess(res, {
    statusCode: 200,
    message: "Server is healthy",
    data: {
      uptime: Math.floor(process.uptime()),
      database: dbState,
      timestamp: new Date().toISOString(),
    },
  });
});

router.use("/auth", authRoutes);
router.use("/orders", orderRoutes);
router.use("/banks", bankRoutes);
router.use("/withdrawals", withdrawalRoutes);
router.use("/wallet", walletRoutes);
router.use("/bonuses", bonusRoutes);
router.use("/team", teamRoutes);
router.use("/admin", adminRoutes);
router.use("/", contentRoutes);

module.exports = router;
