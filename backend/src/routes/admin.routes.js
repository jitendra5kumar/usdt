const express = require("express");
const adminController = require("../controllers/admin.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  adminCreateUserSchema,
  adminUpdateUserSchema,
  adminBankAccountSchema,
  updatePlatformSettingsSchema,
} = require("../validators/admin.validator");
const {
  packageBodySchema,
  updateOrderStatusSchema,
} = require("../validators/order.validator");
const {
  updateWithdrawalStatusSchema,
} = require("../validators/withdrawal.validator");
const {
  messageBodySchema,
  articleBodySchema,
} = require("../validators/content.validator");

const router = express.Router();

router.use(protect, authorize("admin"));

// Overview Analytics & KPIs
router.get("/overview", adminController.getOverview);

// Users & Admins Directory, Detail, Block/Unblock, Delete & Bank CRUD
router.get("/users", adminController.getUsers);
router.post(
  "/users",
  validate(adminCreateUserSchema),
  adminController.createUser
);
router.get("/users/:id", adminController.getUserDetail);
router.patch(
  "/users/:id",
  validate(adminUpdateUserSchema),
  adminController.updateUser
);
router.delete("/users/:id", adminController.deleteUser);

router.post(
  "/users/:id/banks",
  validate(adminBankAccountSchema),
  adminController.addUserBank
);
router.put(
  "/users/:id/banks/:bankId",
  validate(adminBankAccountSchema),
  adminController.updateUserBank
);
router.delete("/users/:id/banks/:bankId", adminController.deleteUserBank);

// Buy Orders Management
router.get("/orders", adminController.getBuyOrders);
router.patch(
  "/orders/:id/status",
  validate(updateOrderStatusSchema),
  adminController.updateBuyOrderStatus
);

// Withdrawals / Sell Queue Management
router.get("/withdrawals", adminController.getWithdrawals);
router.patch(
  "/withdrawals/:id/status",
  validate(updateWithdrawalStatusSchema),
  adminController.updateWithdrawalStatus
);

// INR Packages CRUD
router.get("/packages", adminController.getPackages);
router.post(
  "/packages",
  validate(packageBodySchema),
  adminController.createPackage
);
router.put(
  "/packages/:id",
  validate(packageBodySchema),
  adminController.updatePackage
);
router.delete("/packages/:id", adminController.deletePackage);

// Broadcast Messages CRUD
router.get("/messages", adminController.getMessages);
router.post(
  "/messages",
  validate(messageBodySchema),
  adminController.createMessage
);
router.put(
  "/messages/:id",
  validate(messageBodySchema),
  adminController.updateMessage
);
router.delete("/messages/:id", adminController.deleteMessage);

// Learn & Earn Articles CRUD
router.get("/articles", adminController.getArticles);
router.post(
  "/articles",
  validate(articleBodySchema),
  adminController.createArticle
);
router.put(
  "/articles/:id",
  validate(articleBodySchema),
  adminController.updateArticle
);
router.delete("/articles/:id", adminController.deleteArticle);

// Live Platform Settings
router.get("/settings", adminController.getSettings);
router.put(
  "/settings",
  validate(updatePlatformSettingsSchema),
  adminController.updateSettings
);

module.exports = router;
