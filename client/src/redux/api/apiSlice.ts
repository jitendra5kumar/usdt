import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithReauth } from "@/services/api";

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "User",
    "Wallet",
    "Stats",
    "Quota",
    "Market",
    "Packages",
    "BuyOrders",
    "Banks",
    "Withdrawals",
    "NewbieBonus",
    "DailyBonus",
    "Team",
    "Messages",
    "Articles",
    "AdminOverview",
    "AdminUsers",
    "AdminUserDetail",
    "AdminOrders",
    "AdminWithdrawals",
    "AdminPackages",
    "AdminMessages",
    "AdminArticles",
    "AdminSettings",
  ],
  endpoints: () => ({}),
});
