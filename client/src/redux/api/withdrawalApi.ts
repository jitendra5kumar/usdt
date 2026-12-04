import { apiSlice, type ApiEnvelope } from "./apiSlice";
import { updateUserState } from "@/redux/slices/authSlice";

export interface WithdrawalRecord {
  _id: string;
  orderNumber: string;
  bankSnapshot: {
    bankName: string;
    accountHolder: string;
    accountNumberLast4: string;
    ifscCode: string;
    upiId: string;
  };
  amount: number;
  fee: number;
  netAmount: number;
  status: "Pending" | "Completed" | "Rejected";
  remarks?: string;
  createdAt: string;
}

export const withdrawalApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getWithdrawals: builder.query<
      ApiEnvelope<WithdrawalRecord[]>,
      { status?: string; page?: number; limit?: number } | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.status && params.status !== "All") {
          searchParams.set("status", params.status);
        }
        if (params?.page) searchParams.set("page", String(params.page));
        if (params?.limit) searchParams.set("limit", String(params.limit));
        const qs = searchParams.toString();
        return qs ? `/withdrawals?${qs}` : "/withdrawals";
      },
      providesTags: ["Withdrawals"],
    }),

    submitWithdrawal: builder.mutation<
      ApiEnvelope<{ withdrawal: WithdrawalRecord; availableBalance: number }>,
      { amount: number; bankAccountId?: string }
    >({
      query: (body) => ({
        url: "/withdrawals",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data !== undefined) {
            dispatch(
              updateUserState({ tcoinBalance: data.data.availableBalance })
            );
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["Withdrawals", "User", "Wallet", "Stats", "Quota"],
    }),
  }),
});

export const { useGetWithdrawalsQuery, useSubmitWithdrawalMutation } =
  withdrawalApi;
