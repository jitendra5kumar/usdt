const mongoose = require("mongoose");

const broadcastMessageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Message title is required"],
      trim: true,
      maxlength: 160,
    },
    tag: {
      type: String,
      required: true,
      trim: true,
      default: "Announcement",
    },
    iconType: {
      type: String,
      enum: ["megaphone", "sparkles"],
      default: "megaphone",
    },
    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
      maxlength: 2000,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

broadcastMessageSchema.index({ isActive: 1, publishedAt: -1 });

module.exports = mongoose.model("BroadcastMessage", broadcastMessageSchema);
