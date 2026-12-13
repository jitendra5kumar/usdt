const express = require("express");
const orderController = require("../controllers/order.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { uploadProof } = require("../middlewares/upload.middleware");
const {
  buyInrSchema,
  buyUsdtSchema,
  listBuyOrdersSchema,
  packageBodySchema,
  updateOrderStatusSchema,
} = require("../validators/order.validator");

const router = express.Router();

// Public market overview, INR package listings & Rynpp payment webhook
router.get("/market", orderController.getMarketOverview);
router.get("/packages", orderController.getPackages);
router.post(["/rynpp-webhook", "/callback"], orderController.rynppWebhook);

// Admin CRUD for INR packages
router.post(
  "/packages",
  protect,
  authorize("admin"),
  validate(packageBodySchema),
  orderController.createPackage
);
router.put(
  "/packages/:id",
  protect,
  authorize("admin"),
  validate(packageBodySchema),
  orderController.updatePackage
);
router.delete(
  "/packages/:id",
  protect,
  authorize("admin"),
  orderController.deletePackage
);

// Authenticated User Buy Order Flows
router.get(
  "/buy",
  protect,
  validate(listBuyOrdersSchema),
  orderController.getMyBuyOrders
);

router.get("/buy/:id", protect, orderController.getMyBuyOrderById);

router.post(
  "/buy/:id/verify-gateway",
  protect,
  orderController.verifyMyBuyOrderGateway
);

router.post(
  "/buy-inr",
  protect,
  uploadProof.single("proof"),
  validate(buyInrSchema),
  orderController.createInrBuyOrder
);

router.post(
  "/buy-usdt",
  protect,
  uploadProof.single("proof"),
  validate(buyUsdtSchema),
  orderController.createUsdtBuyOrder
);

router.patch("/buy/:id/cancel", protect, orderController.cancelMyBuyOrder);

router.patch(
  "/buy/:id/confirm",
  protect,
  uploadProof.single("proof"),
  orderController.confirmMyBuyOrder
);

// Admin Order Settlement / Cancellation
router.patch(
  "/buy/:id/status",
  protect,
  authorize("admin"),
  validate(updateOrderStatusSchema),
  orderController.adminUpdateOrderStatus
);

module.exports = router;
