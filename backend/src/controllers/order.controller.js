const orderService = require("../services/order.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getMarketOverview = asyncHandler(async (_req, res) => {
  const overview = await orderService.getMarketOverview();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Market overview fetched",
    data: overview,
  });
});

const getPackages = asyncHandler(async (req, res) => {
  const packages = await orderService.listPackages({
    range: req.query.range || "All",
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: "INR packages fetched",
    data: packages,
  });
});

const createPackage = asyncHandler(async (req, res) => {
  const pkg = await orderService.createPackage(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Order package created",
    data: pkg,
  });
});

const updatePackage = asyncHandler(async (req, res) => {
  const pkg = await orderService.updatePackage(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Order package updated",
    data: pkg,
  });
});

const deletePackage = asyncHandler(async (req, res) => {
  await orderService.deletePackage(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Order package deleted",
  });
});

const createInrBuyOrder = asyncHandler(async (req, res) => {
  const paymentProofUrl = req.file ? `/uploads/proofs/${req.file.filename}` : null;
  const clientOrigin = req.headers.origin || null;
  const order = await orderService.createInrBuyOrder({
    userId: req.user._id,
    buyerUser: req.user,
    packageId: req.body.packageId,
    amount: req.body.amount,
    percent: req.body.percent,
    gameName: req.body.gameName,
    utrOrTxHash: req.body.utrOrTxHash,
    paymentProofUrl,
    clientOrigin,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: `Order ${order.orderNumber} for ₹${order.amount.toLocaleString("en-IN")} initiated!`,
    data: order,
  });
});

const getMyBuyOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getUserBuyOrderById({
    orderId: req.params.id,
    userId: req.user._id,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Order details fetched",
    data: order,
  });
});

const verifyMyBuyOrderGateway = asyncHandler(async (req, res) => {
  const result = await orderService.verifyInrGatewayOrder({
    orderId: req.params.id,
    userId: req.user._id,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: result.message,
    data: result,
  });
});

const rynppWebhook = asyncHandler(async (req, res) => {
  const incoming =
    req.body && Object.keys(req.body).length > 0 ? req.body : req.query || {};
  const result = await orderService.handleRynppWebhook(incoming, {
    headers: req.headers || {},
    query: req.query || {},
    rawBody: req.rawBody || "",
  });

  if (result.responseType === "text") {
    return res.status(200).type("text/plain").send(result.body);
  }

  return res.status(200).json(result.body);
});

const createUsdtBuyOrder = asyncHandler(async (req, res) => {
  const paymentProofUrl = req.file ? `/uploads/proofs/${req.file.filename}` : null;
  const order = await orderService.createUsdtBuyOrder({
    userId: req.user._id,
    usdtAmount: req.body.usdtAmount,
    utrOrTxHash: req.body.utrOrTxHash,
    paymentProofUrl,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: "Payment proof submitted for review!",
    data: order,
  });
});

const getMyBuyOrders = asyncHandler(async (req, res) => {
  const { items, pagination } = await orderService.listUserBuyOrders(
    req.user._id,
    req.query
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: "Buy orders fetched",
    data: items,
    meta: pagination,
  });
});

const cancelMyBuyOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelUserBuyOrder({
    orderId: req.params.id,
    userId: req.user._id,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Order cancelled successfully",
    data: order,
  });
});

const confirmMyBuyOrder = asyncHandler(async (req, res) => {
  const paymentProofUrl = req.file ? `/uploads/proofs/${req.file.filename}` : null;
  const order = await orderService.confirmUserBuyOrderPayment({
    orderId: req.params.id,
    userId: req.user._id,
    utrOrTxHash: req.body?.utrOrTxHash,
    paymentProofUrl,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `Order ${order.orderNumber} settled! ₹${order.totalReturn.toLocaleString("en-IN")} credited.`,
    data: order,
  });
});

const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.adminUpdateOrderStatus({
    orderId: req.params.id,
    status: req.body.status,
    utrOrTxHash: req.body.utrOrTxHash,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: `Order status updated to ${order.status}`,
    data: order,
  });
});

module.exports = {
  getMarketOverview,
  getPackages,
  createPackage,
  updatePackage,
  deletePackage,
  createInrBuyOrder,
  getMyBuyOrderById,
  verifyMyBuyOrderGateway,
  rynppWebhook,
  createUsdtBuyOrder,
  getMyBuyOrders,
  cancelMyBuyOrder,
  confirmMyBuyOrder,
  adminUpdateOrderStatus,
};
