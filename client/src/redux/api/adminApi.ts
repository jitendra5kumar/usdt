import { apiSlice, type ApiEnvelope } from "./apiSlice";
import type { UserProfile } from "@/redux/slices/authSlice";
import type { BuyOrderRecord, InrPackageItem } from "./orderApi";
import type { WithdrawalRecord } from "./withdrawalApi";
import type { BankAccountRecord } from "./bankApi";
import type { QuotaTransactionRecord } from "./walletApi";
import type { ArticleGuideItem, BroadcastMessageItem } from "./contentApi";

export interface AdminUserSummary {
  _id: string;
  uid: string;
  username: string;
  mobileNumber: string;
  inviteCode?: string;
}

export interface AdminBuyOrderItem extends Omit<BuyOrderRecord, "user"> {
  user?: AdminUserSummary | null;
}

export interface AdminWithdrawalItem extends WithdrawalRecord {
  user?: AdminUserSummary | null;
  withdrawalNumber?: number;
  withdrawalAttempt?: number;
  userTotalWithdrawals?: number;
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
    totalAdmins?: number;
    blockedUsers?: number;
    todaySignups: number;
    vipUsers: number;
    totalTcoinLiability: number;
    totalCommissionsPaid: number;
    completedOrdersCount: number;
    totalDepositVolumeInr: number;
    todayDepositOrdersCount?: number;
    todayDepositVolumeInr?: number;
    totalInrOrdersVolume: number;
    totalUsdtUnitsVolume: number;
    totalOrderIncomePaid: number;
    pendingBuyOrdersCount: number;
    completedWithdrawalsCount: number;
    totalCompletedPayoutsInr: number;
    todayWithdrawalsCount?: number;
    todayWithdrawalsAmountInr?: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmountInr: number;
  };
  chartTrend: AdminChartPoint[];
  recentBuyOrders: AdminBuyOrderItem[];
  recentWithdrawals: AdminWithdrawalItem[];
}

export interface AdminTeamMemberDetail {
  _id: string;
  uid: string;
  username: string;
  mobileNumber: string;
  isBlocked: boolean;
  tcoinBalance: number;
  level: 1 | 2 | 3;
  joinedAt: string;
  commissionContributed: number;
}

export interface AdminUserFullDetail {
  user: UserProfile & {
    referredBy?: AdminUserSummary | null;
    lastLoginAt?: string | null;
  };
  bankAccounts: BankAccountRecord[];
  buyOrders: BuyOrderRecord[];
  withdrawals: WithdrawalRecord[];
  quotaHistory: QuotaTransactionRecord[];
  team: {
    totalMembers: number;
    totalCommission: number;
    tiers: {
      level1: { count: number; commission: number };
      level2: { count: number; commission: number };
      level3: { count: number; commission: number };
    };
    sponsoredMembers: AdminTeamMemberDetail[];
  };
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
  minWithdrawalAmountInr?: number;
  rynppUserToken?: string;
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

    // Users & Admins Directory
    getAdminUsers: builder.query<
      ApiEnvelope<UserProfile[]>,
      {
        search?: string;
        role?: "user" | "admin" | "All";
        status?: "All" | "Active" | "Blocked";
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.role) sp.set("role", params.role);
        if (params?.status && params.status !== "All")
          sp.set("status", params.status);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/users?${qs}` : "/admin/users";
      },
      providesTags: ["AdminUsers"],
    }),

    createAdminUser: builder.mutation<
      ApiEnvelope<UserProfile>,
      {
        mobileNumber: string;
        password: string;
        username?: string;
        role: "user" | "admin";
        isVip?: boolean;
      }
    >({
      query: (body) => ({
        url: "/admin/users",
        method: "POST",
        body,
      }),
      invalidatesTags: ["AdminUsers", "AdminOverview"],
    }),

    getAdminUserDetail: builder.query<
      ApiEnvelope<AdminUserFullDetail>,
      string
    >({
      query: (id) => `/admin/users/${id}`,
      providesTags: (_res, _err, id) => [{ type: "AdminUserDetail", id }],
    }),

    updateAdminUser: builder.mutation<
      ApiEnvelope<UserProfile>,
      {
        id: string;
        username?: string;
        mobileNumber?: string;
        newPassword?: string;
        role?: "user" | "admin";
        isVip?: boolean;
        isVerified?: boolean;
        isBlocked?: boolean;
        needWithdrawAmount?: number;
        balanceAdjustment?: number;
        adjustmentReason?: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/admin/users/${id}`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "AdminUsers",
        { type: "AdminUserDetail", id },
        "AdminOverview",
        "User",
        "Wallet",
        "Stats",
        "Quota",
      ],
    }),

    deleteAdminUser: builder.mutation<
      ApiEnvelope<{ deletedId: string; uid: string }>,
      string
    >({
      query: (id) => ({
        url: `/admin/users/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["AdminUsers", "AdminOverview"],
    }),

    // Admin User Bank Account CRUD
    addAdminUserBank: builder.mutation<
      ApiEnvelope<BankAccountRecord>,
      {
        userId: string;
        bankName: string;
        accountHolder: string;
        accountNumber: string;
        ifscCode: string;
        upiId: string;
        isPrimary?: boolean;
      }
    >({
      query: ({ userId, ...body }) => ({
        url: `/admin/users/${userId}/banks`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { userId }) => [
        { type: "AdminUserDetail", id: userId },
        "Banks",
      ],
    }),

    updateAdminUserBank: builder.mutation<
      ApiEnvelope<BankAccountRecord>,
      {
        userId: string;
        bankId: string;
        bankName: string;
        accountHolder: string;
        accountNumber: string;
        ifscCode: string;
        upiId: string;
        isPrimary?: boolean;
      }
    >({
      query: ({ userId, bankId, ...body }) => ({
        url: `/admin/users/${userId}/banks/${bankId}`,
        method: "PUT",
        body,
      }),
      invalidatesTags: (_res, _err, { userId }) => [
        { type: "AdminUserDetail", id: userId },
        "Banks",
      ],
    }),

    deleteAdminUserBank: builder.mutation<
      ApiEnvelope<null>,
      { userId: string; bankId: string }
    >({
      query: ({ userId, bankId }) => ({
        url: `/admin/users/${userId}/banks/${bankId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_res, _err, { userId }) => [
        { type: "AdminUserDetail", id: userId },
        "Banks",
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
        "AdminUserDetail",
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
      {
        status?: string;
        frequency?: string;
        search?: string;
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.status && params.status !== "All")
          sp.set("status", params.status);
        if (params?.frequency && params.frequency !== "All")
          sp.set("frequency", params.frequency);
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
      {
        id: string;
        status: "Processing" | "Completed" | "Rejected";
        remarks?: string;
      }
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
        "AdminUserDetail",
        "Withdrawals",
        "User",
        "Wallet",
        "Stats",
        "Quota",
      ],
    }),

    // INR Packages CRUD
    getAdminPackages: builder.query<
      ApiEnvelope<AdminPackageItem[]>,
      { page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/packages?${qs}` : "/admin/packages";
      },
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
        gameName?: string;
        expiryMinutes?: number;
        expirySeconds?: number;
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
        gameName?: string;
        expiryMinutes?: number;
        expirySeconds?: number;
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
    getAdminMessages: builder.query<
      ApiEnvelope<AdminMessageItem[]>,
      { search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/messages?${qs}` : "/admin/messages";
      },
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
    getAdminArticles: builder.query<
      ApiEnvelope<AdminArticleItem[]>,
      { search?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        const qs = sp.toString();
        return qs ? `/admin/articles?${qs}` : "/admin/articles";
      },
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
  useCreateAdminUserMutation,
  useGetAdminUserDetailQuery,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useAddAdminUserBankMutation,
  useUpdateAdminUserBankMutation,
  useDeleteAdminUserBankMutation,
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
