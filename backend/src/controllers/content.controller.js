const contentService = require("../services/content.service");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");

const getMessages = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page || "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "20", 10)));
  const { items, pagination } = await contentService.listMessages({ page, limit });

  return sendSuccess(res, {
    statusCode: 200,
    message: "Broadcast messages fetched",
    data: items,
    meta: pagination,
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
  const articles = await contentService.listArticles();
  return sendSuccess(res, {
    statusCode: 200,
    message: "Learn & Earn guides fetched",
    data: articles,
  });
});

const getArticleBySlug = asyncHandler(async (req, res) => {
  const article = await contentService.getArticleBySlug(req.params.slug);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Article fetched",
    data: article,
  });
});

const createArticle = asyncHandler(async (req, res) => {
  const article = await contentService.createArticle(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: "Article created",
    data: article,
  });
});

const updateArticle = asyncHandler(async (req, res) => {
  const article = await contentService.updateArticle(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Article updated",
    data: article,
  });
});

const deleteArticle = asyncHandler(async (req, res) => {
  await contentService.deleteArticle(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: "Article deleted",
  });
});

module.exports = {
  getMessages,
  createMessage,
  updateMessage,
  deleteMessage,
  getArticles,
  getArticleBySlug,
  createArticle,
  updateArticle,
  deleteArticle,
};
