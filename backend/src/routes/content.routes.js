const express = require("express");
const contentController = require("../controllers/content.controller");
const { protect, authorize } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  messageBodySchema,
  articleBodySchema,
} = require("../validators/content.validator");

const router = express.Router();

// Public Broadcast Messages & Articles
router.get("/messages", contentController.getMessages);
router.get("/articles", contentController.getArticles);
router.get("/articles/:slug", contentController.getArticleBySlug);

// Admin Content Management
router.post(
  "/messages",
  protect,
  authorize("admin"),
  validate(messageBodySchema),
  contentController.createMessage
);
router.put(
  "/messages/:id",
  protect,
  authorize("admin"),
  validate(messageBodySchema),
  contentController.updateMessage
);
router.delete(
  "/messages/:id",
  protect,
  authorize("admin"),
  contentController.deleteMessage
);

router.post(
  "/articles",
  protect,
  authorize("admin"),
  validate(articleBodySchema),
  contentController.createArticle
);
router.put(
  "/articles/:id",
  protect,
  authorize("admin"),
  validate(articleBodySchema),
  contentController.updateArticle
);
router.delete(
  "/articles/:id",
  protect,
  authorize("admin"),
  contentController.deleteArticle
);

module.exports = router;
