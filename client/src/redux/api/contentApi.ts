import { apiSlice, type ApiEnvelope } from "./apiSlice";

export interface BroadcastMessageItem {
  _id: string;
  title: string;
  tag: string;
  iconType: "megaphone" | "sparkles";
  content: string;
  publishedAt: string;
  createdAt: string;
}

export interface ArticleGuideItem {
  _id: string;
  slug: string;
  readTime: string;
  badge: string;
  title: string;
  description: string;
  bannerBg: string;
  iconKey: "briefcase" | "users" | "shield-alert" | "pending-badge";
  content: {
    heading: string;
    sections: { title: string; body: string }[];
    tips?: string[];
  };
}

export const contentApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMessages: builder.query<
      ApiEnvelope<BroadcastMessageItem[]>,
      { page?: number; limit?: number } | void
    >({
      query: (params) => {
        const page = params?.page || 1;
        const limit = params?.limit || 20;
        return `/messages?page=${page}&limit=${limit}`;
      },
      providesTags: ["Messages"],
    }),

    getArticles: builder.query<ApiEnvelope<ArticleGuideItem[]>, void>({
      query: () => "/articles",
      providesTags: ["Articles"],
    }),
  }),
});

export const { useGetMessagesQuery, useGetArticlesQuery } = contentApi;
