const mongoose = require("mongoose");

const articleSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    readTime: {
      type: String,
      required: true,
      trim: true,
    },
    badge: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    bannerBg: {
      type: String,
      required: true,
      trim: true,
    },
    iconKey: {
      type: String,
      enum: ["briefcase", "users", "shield-alert", "pending-badge"],
      default: "briefcase",
    },
    content: {
      heading: { type: String, required: true },
      sections: [
        {
          title: { type: String, required: true },
          body: { type: String, required: true },
        },
      ],
      tips: [{ type: String }],
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

articleSchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model("Article", articleSchema);
