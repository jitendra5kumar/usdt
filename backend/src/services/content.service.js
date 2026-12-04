const BroadcastMessage = require("../models/BroadcastMessage");
const Article = require("../models/Article");
const AppError = require("../utils/AppError");

const listMessages = async ({ page = 1, limit = 20 }) => {
  const skip = (page - 1) * limit;
  const query = { isActive: true };

  const [items, total] = await Promise.all([
    BroadcastMessage.find(query)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    BroadcastMessage.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const createMessage = async (payload) => {
  return BroadcastMessage.create(payload);
};

const updateMessage = async (id, payload) => {
  const msg = await BroadcastMessage.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!msg) throw new AppError("Broadcast message not found", 404);
  return msg;
};

const deleteMessage = async (id) => {
  const msg = await BroadcastMessage.findByIdAndDelete(id);
  if (!msg) throw new AppError("Broadcast message not found", 404);
  return msg;
};

const listArticles = async () => {
  return Article.find({ isActive: true }).sort({ sortOrder: 1, createdAt: 1 });
};

const getArticleBySlug = async (slug) => {
  const article = await Article.findOne({ slug: slug.toLowerCase(), isActive: true });
  if (!article) throw new AppError("Article not found", 404);
  return article;
};

const createArticle = async (payload) => {
  return Article.create(payload);
};

const updateArticle = async (id, payload) => {
  const article = await Article.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  });
  if (!article) throw new AppError("Article not found", 404);
  return article;
};

const deleteArticle = async (id) => {
  const article = await Article.findByIdAndDelete(id);
  if (!article) throw new AppError("Article not found", 404);
  return article;
};

module.exports = {
  listMessages,
  createMessage,
  updateMessage,
  deleteMessage,
  listArticles,
  getArticleBySlug,
  createArticle,
  updateArticle,
  deleteArticle,
};
