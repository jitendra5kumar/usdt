const adminService = require("../services/admin.service");
const orderService = require("../services/order.service");
const withdrawalService = require("../services/withdrawal.service");
const contentService = require("../services/content.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getOverview = asyncHandler(async (_req, res) => {
  const data = await adminService.getDashboardOverview();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Admin dashboard overview fetched",
    data,
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const { items, pagination } = await adminService.listUsers({
    search: req.query.search || "",
    role: req.query.role || "All",
    page,
    limit,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Users fetched",
    data: items,
    meta: pagination,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const updated = await adminService.updateUserByAdmin(
    req.params.id,
    req.body,
    req.user
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `User ${updated.username} updated successfully`,
    data: updated,
  });
});

const getBuyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const { items, pagination } = await adminService.listAllBuyOrders({
    status: req.query.status || "All",
    type: req.query.type || "All",
    search: req.query.search || "",
    page,
    limit,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "All buy orders fetched",
    data: items,
    meta: pagination,
  });
});

const updateBuyOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.adminUpdateOrderStatus({
    orderId: req.params.id,
    status: req.body.status,
    utrOrTxHash: req.body.utrOrTxHash,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: `Order ${order.orderNumber} marked as ${order.status}`,
    data: order,
  });
});

const getWithdrawals = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const { items, pagination } = await adminService.listAllWithdrawals({
    status: req.query.status || "All",
    search: req.query.search || "",
    page,
    limit,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "All withdrawals fetched",
    data: items,
    meta: pagination,
  });
});

const updateWithdrawalStatus = asyncHandler(async (req, res) => {
  const updated = await withdrawalService.adminUpdateWithdrawalStatus(
    req.params.id,
    req.body
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: `Withdrawal ${updated.orderNumber} ${updated.status.toLowerCase()}`,
    data: updated,
  });
});

const getPackages = asyncHandler(async (_req, res) => {
  const packages = await adminService.listAllPackages();
  return sendSuccess(res, {
    statusCode: 200,
    message: "All packages fetched",
    data: packages,
  });
});

const createPackage = asyncHandler(async (req, res) => {
  const pkg = await orderService.createPackage(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: `Package ₹${pkg.amount} created`,
    data: pkg,
  });
});

const updatePackage = asyncHandler(async (req, res) => {
  const pkg = await orderService.updatePackage(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: `Package ₹${pkg.amount} updated`,
    data: pkg,
  });
});

const deletePackage = asyncHandler(async (req, res) => {
  await orderService.deletePackage(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Package deleted",
  });
});

const getMessages = asyncHandler(async (_req, res) => {
  const messages = await adminService.listAllMessages();
  return sendSuccess(res, {
    statusCode: 200,
    message: "All broadcast messages fetched",
    data: messages,
  });
});

const createMessage = asyncHandler(async (req, res) => {
  const msg = await contentService.createMessage(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Broadcast message published",
    data: msg,
  });
});

const updateMessage = asyncHandler(async (req, res) => {
  const msg = await contentService.updateMessage(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Broadcast message updated",
    data: msg,
  });
});

const deleteMessage = asyncHandler(async (req, res) => {
  await contentService.deleteMessage(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Broadcast message deleted",
  });
});

const getArticles = asyncHandler(async (_req, res) => {
  const articles = await adminService.listAllArticles();
  return sendSuccess(res, {
    statusCode: 200,
    message: "All articles fetched",
    data: articles,
  });
});

const createArticle = asyncHandler(async (req, res) => {
  const article = await contentService.createArticle(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Learn & Earn guide created",
    data: article,
  });
});

const updateArticle = asyncHandler(async (req, res) => {
  const article = await contentService.updateArticle(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Learn & Earn guide updated",
    data: article,
  });
});

const deleteArticle = asyncHandler(async (req, res) => {
  await contentService.deleteArticle(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Learn & Earn guide deleted",
  });
});

const getSettings = asyncHandler(async (_req, res) => {
  const settings = await adminService.getPlatformSettings();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Platform settings fetched",
    data: settings,
  });
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await adminService.updatePlatformSettings(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Platform settings saved successfully!",
    data: settings,
  });
});

module.exports = {
  getOverview,
  getUsers,
  updateUser,
  getBuyOrders,
  updateBuyOrderStatus,
  getWithdrawals,
  updateWithdrawalStatus,
  getPackages,
  createPackage,
  updatePackage,
  deletePackage,
  getMessages,
  createMessage,
  updateMessage,
  deleteMessage,
  getArticles,
  createArticle,
  updateArticle,
  deleteArticle,
  getSettings,
  updateSettings,
};
