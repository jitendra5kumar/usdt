const { z } = require("zod");

const messageBodySchema = z.object({
  body: z.object({
    title: z.string().trim().min(2).max(160),
    tag: z.string().trim().min(2).max(40).default("Announcement"),
    iconType: z.enum(["megaphone", "sparkles"]).optional().default("megaphone"),
    content: z.string().trim().min(5).max(2000),
    isActive: z.boolean().optional().default(true),
  }),
});

const articleBodySchema = z.object({
  body: z.object({
    slug: z.string().trim().min(2).max(100),
    readTime: z.string().trim().min(2).max(30),
    badge: z.string().trim().min(2).max(50),
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(5).max(400),
    bannerBg: z.string().trim().min(3).max(150),
    iconKey: z
      .enum(["briefcase", "users", "shield-alert", "pending-badge"])
      .optional()
      .default("briefcase"),
    content: z.object({
      heading: z.string().trim().min(3),
      sections: z
        .array(
          z.object({
            title: z.string().trim().min(1),
            body: z.string().trim().min(1),
          })
        )
        .min(1),
      tips: z.array(z.string().trim()).optional().default([]),
    }),
    sortOrder: z.coerce.number().int().optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
});

module.exports = {
  messageBodySchema,
  articleBodySchema,
};
