import { apiSlice, type ApiEnvelope } from "./apiSlice";
import type { UserProfile } from "@/redux/slices/authSlice";
import type { BuyOrderRecord, InrPackageItem } from "./orderApi";
import type { WithdrawalRecord } from "./withdrawalApi";
import type { ArticleGuideItem, BroadcastMessageItem } from "./contentApi";

export interface AdminUserSummary {
  _id: string;
  uid: string;
  username: string;
  mobileNumber: string;
}

export interface AdminBuyOrderItem extends Omit<BuyOrderRecord, "user"> {
  user?: AdminUserSummary | null;
}

export interface AdminWithdrawalItem extends WithdrawalRecord {
  user?: AdminUserSummary | null;
}

export interface AdminChartPoint {
  date: string;
  label: string;
  depositsInr: number;
  ordersCount: number;
  payoutsInr: number;
}

export interface AdminOverviewData {
  kpis: {
    totalUsers: number;
    todaySignups: number;
    vipUsers: number;
    totalTcoinLiability: number;
    totalCommissionsPaid: number;
    completedOrdersCount: number;
    totalDepositVolumeInr: number;
    totalInrOrdersVolume: number;
    totalUsdtUnitsVolume: number;
    totalOrderIncomePaid: number;
    pendingBuyOrdersCount: number;
    completedWithdrawalsCount: number;
    totalCompletedPayoutsInr: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmountInr: number;
  };
  chartTrend: AdminChartPoint[];
  recentBuyOrders: AdminBuyOrderItem[];
  recentWithdrawals: AdminWithdrawalItem[];
}

export interface PlatformSettingsRecord {
  _id: string;
  usdtBaseRateInr: number;
  usdtBonusPerUnitInr: number;
  trc20Address: string;
  depositValidityMinutes: number;
  inrRewardRateRange: string;
  inrSamplePay: number;
  inrSampleReceive: number;
  maintenanceMode: boolean;
}

export interface AdminPackageItem extends InrPackageItem {
  sortOrder: number;
}

export interface AdminMessageItem extends BroadcastMessageItem {
  isActive: boolean;
}

export interface AdminArticleItem extends ArticleGuideItem {
  sortOrder: number;
  isActive: boolean;
}

export const adminApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getAdminOverview: builder.query<ApiEnvelope<AdminOverviewData>, void>({
      query: () => "/admin/overview",
      providesTags: ["AdminOverview"],
    }),

    // Users Management
    getAdminUsers: builder.query<
      ApiEnvelope<UserProfile[]>,
      { search?: string; role?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.role && params.role !== "All") sp.set("role", params.role);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/users?${qs}` : "/admin/users";
      },
      providesTags: ["AdminUsers"],
    }),

    updateAdminUser: builder.mutation<
      ApiEnvelope<UserProfile>,
      {
        id: string;
        role?: "user" | "admin";
        isVip?: boolean;
        isVerified?: boolean;
        balanceAdjustment?: number;
        adjustmentReason?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/users/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "AdminUsers",
        "AdminOverview",
        "User",
        "Wallet",
        "Stats",
        "Quota",
      ],
    }),

    // Buy Orders Management
    getAdminBuyOrders: builder.query<
      ApiEnvelope<AdminBuyOrderItem[]>,
      {
        status?: string;
        type?: string;
        search?: string;
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.status && params.status !== "All")
          sp.set("status", params.status);
        if (params?.type && params.type !== "All") sp.set("type", params.type);
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/orders?${qs}` : "/admin/orders";
      },
      providesTags: ["AdminOrders"],
    }),

    updateAdminOrderStatus: builder.mutation<
      ApiEnvelope<AdminBuyOrderItem>,
      { id: string; status: "Completed" | "Cancel"; utrOrTxHash?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/orders/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "AdminOrders",
        "AdminOverview",
        "AdminUsers",
        "BuyOrders",
        "User",
        "Wallet",
        "Stats",
        "Quota",
        "DailyBonus",
        "Team",
      ],
    }),

    // Withdrawals Management
    getAdminWithdrawals: builder.query<
      ApiEnvelope<AdminWithdrawalItem[]>,
      { status?: string; search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.status && params.status !== "All")
          sp.set("status", params.status);
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/withdrawals?${qs}` : "/admin/withdrawals";
      },
      providesTags: ["AdminWithdrawals"],
    }),

    updateAdminWithdrawalStatus: builder.mutation<
      ApiEnvelope<AdminWithdrawalItem>,
      { id: string; status: "Completed" | "Rejected"; remarks?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/withdrawals/${id}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: [
        "AdminWithdrawals",
        "AdminOverview",
        "AdminUsers",
        "Withdrawals",
        "User",
        "Wallet",
        "Stats",
        "Quota",
      ],
    }),

    // INR Packages CRUD
    getAdminPackages: builder.query<ApiEnvelope<AdminPackageItem[]>, void>({
      query: () => "/admin/packages",
      providesTags: ["AdminPackages"],
    }),

    createAdminPackage: builder.mutation<
      ApiEnvelope<AdminPackageItem>,
      {
        amount: number;
        percent: number;
        income?: number;
        totalReturn?: number;
        paymentMethod?: string;
        isActive?: boolean;
        sortOrder?: number;
      }
    >({
      query: (body) => ({
        url: "/admin/packages",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminPackages", "Packages"],
    }),

    updateAdminPackage: builder.mutation<
      ApiEnvelope<AdminPackageItem>,
      {
        id: string;
        amount: number;
        percent: number;
        income?: number;
        totalReturn?: number;
        paymentMethod?: string;
        isActive?: boolean;
        sortOrder?: number;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/packages/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminPackages", "Packages"],
    }),

    deleteAdminPackage: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({
        url: `/admin/packages/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminPackages", "Packages"],
    }),

    // Broadcast Messages CRUD
    getAdminMessages: builder.query<ApiEnvelope<AdminMessageItem[]>, void>({
      query: () => "/admin/messages",
      providesTags: ["AdminMessages"],
    }),

    createAdminMessage: builder.mutation<
      ApiEnvelope<AdminMessageItem>,
      {
        title: string;
        tag: string;
        iconType: "megaphone" | "sparkles";
        content: string;
        isActive?: boolean;
      }
    >({
      query: (body) => ({
        url: "/admin/messages",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminMessages", "Messages"],
    }),

    updateAdminMessage: builder.mutation<
      ApiEnvelope<AdminMessageItem>,
      {
        id: string;
        title: string;
        tag: string;
        iconType: "megaphone" | "sparkles";
        content: string;
        isActive?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/messages/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminMessages", "Messages"],
    }),

    deleteAdminMessage: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({
        url: `/admin/messages/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminMessages", "Messages"],
    }),

    // Articles CRUD
    getAdminArticles: builder.query<ApiEnvelope<AdminArticleItem[]>, void>({
      query: () => "/admin/articles",
      providesTags: ["AdminArticles"],
    }),

    createAdminArticle: builder.mutation<
      ApiEnvelope<AdminArticleItem>,
      {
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
        sortOrder?: number;
        isActive?: boolean;
      }
    >({
      query: (body) => ({
        url: "/admin/articles",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminArticles", "Articles"],
    }),

    updateAdminArticle: builder.mutation<
      ApiEnvelope<AdminArticleItem>,
      {
        id: string;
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
        sortOrder?: number;
        isActive?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/articles/${id}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminArticles", "Articles"],
    }),

    deleteAdminArticle: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({
        url: `/admin/articles/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminArticles", "Articles"],
    }),

    // Platform Settings
    getAdminSettings: builder.query<ApiEnvelope<PlatformSettingsRecord>, void>({
      query: () => "/admin/settings",
      providesTags: ["AdminSettings"],
    }),

    updateAdminSettings: builder.mutation<
      ApiEnvelope<PlatformSettingsRecord>,
      Omit<PlatformSettingsRecord, "_id">
    >({
      query: (body) => ({
        url: "/admin/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["AdminSettings", "Market"],
    }),
  }),
});

export const {
  useGetAdminOverviewQuery,
  useGetAdminUsersQuery,
  useUpdateAdminUserMutation,
  useGetAdminBuyOrdersQuery,
  useUpdateAdminOrderStatusMutation,
  useGetAdminWithdrawalsQuery,
  useUpdateAdminWithdrawalStatusMutation,
  useGetAdminPackagesQuery,
  useCreateAdminPackageMutation,
  useUpdateAdminPackageMutation,
  useDeleteAdminPackageMutation,
  useGetAdminMessagesQuery,
  useCreateAdminMessageMutation,
  useUpdateAdminMessageMutation,
  useDeleteAdminMessageMutation,
  useGetAdminArticlesQuery,
  useCreateAdminArticleMutation,
  useUpdateAdminArticleMutation,
  useDeleteAdminArticleMutation,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
} = adminApi;
