import { apiSlice, type ApiEnvelope } from "./apiSlice";
import { updateUserState, type UserProfile } from "@/redux/slices/authSlice";
import type { TimeFilterPeriod } from "@/redux/slices/uiSlice";

export interface WalletStatistics {
  period: TimeFilterPeriod;
  inrAmount: number;
  usdtAmount: number;
  profitAmount: number;
  withdrawnAmount: number;
}

export interface QuotaTransactionRecord {
  _id: string;
  title: string;
  category: string;
  type: "credit" | "debit";
  amount: number;
  currency: "INR" | "USDT";
  balanceAfter: number;
  createdAt: string;
}

export const walletApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getWalletStats: builder.query<
      ApiEnvelope<WalletStatistics>,
      TimeFilterPeriod
    >({
      query: (period) =>
        `/wallet/stats?period=${encodeURIComponent(period)}`,
      providesTags: (_res, _err, period) => [{ type: "Stats", id: period }],
    }),

    getQuotaHistory: builder.query<
      ApiEnvelope<QuotaTransactionRecord[]>,
      { page?: number; limit?: number } | void
    >({
      query: (params) => {
        const page = params?.page || 1;
        const limit = params?.limit || 20;
        return `/wallet/quota-history?page=${page}&limit=${limit}`;
      },
      providesTags: ["Quota"],
    }),

    updateProfile: builder.mutation<
      ApiEnvelope<UserProfile>,
      { username: string }
    >({
      query: (body) => ({
        url: "/wallet/profile",
        method: "PATCH",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(updateUserState({ username: data.data.username }));
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["User", "Wallet"],
    }),
  }),
});

export const {
  useGetWalletStatsQuery,
  useGetQuotaHistoryQuery,
  useUpdateProfileMutation,
} = walletApi;
