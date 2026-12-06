import { apiSlice, type ApiEnvelope } from "./apiSlice";
import { updateUserState } from "@/redux/slices/authSlice";

export interface WithdrawalRecord {
  _id: string;
  orderNumber: string;
  bankAccount?:
    | string
    | {
        _id: string;
        accountNumber?: string;
      }
    | null;
  bankSnapshot: {
    bankName: string;
    accountHolder: string;
    accountNumber?: string;
    accountNumberLast4: string;
    ifscCode: string;
    upiId: string;
  };
  amount: number;
  fee: number;
  netAmount: number;
  status: "Pending" | "Processing" | "Completed" | "Rejected";
  remarks?: string;
  createdAt: string;
}

export function getFullWithdrawalAccountNumber(w: WithdrawalRecord): string {
  if (w.bankSnapshot?.accountNumber) {
    return w.bankSnapshot.accountNumber;
  }
  if (
    w.bankAccount &&
    typeof w.bankAccount === "object" &&
    w.bankAccount.accountNumber
  ) {
    return w.bankAccount.accountNumber;
  }
  return w.bankSnapshot?.accountNumberLast4 || "—";
}

export function formatWithdrawalCopyDetails(
  w: WithdrawalRecord & {
    user?: { uid?: string; username?: string; mobileNumber?: string } | null;
  }
): string {
  const lines = [
    `Request #: ${w.orderNumber}`,
    ...(w.user?.username
      ? [
          `User: ${w.user.username}${w.user.uid ? ` (${w.user.uid})` : ""}${
            w.user.mobileNumber ? ` | +91 ${w.user.mobileNumber}` : ""
          }`,
        ]
      : []),
    `Payout Amount: ₹${w.netAmount.toLocaleString("en-IN")}`,
    `Bank Name: ${w.bankSnapshot?.bankName || "—"}`,
    `Account Holder: ${w.bankSnapshot?.accountHolder || "—"}`,
    `Account Number: ${getFullWithdrawalAccountNumber(w)}`,
    `IFSC Code: ${w.bankSnapshot?.ifscCode || "—"}`,
    `UPI ID: ${w.bankSnapshot?.upiId || "—"}`,
    `Status: ${w.status}`,
  ];
  return lines.join("\n");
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
