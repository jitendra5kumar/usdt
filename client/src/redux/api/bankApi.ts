import { apiSlice, type ApiEnvelope } from "./apiSlice";

export interface BankAccountRecord {
  _id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
}

export const bankApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getBanks: builder.query<ApiEnvelope<BankAccountRecord[]>, void>({
      query: () => "/banks",
      providesTags: ["Banks"],
    }),

    addBank: builder.mutation<
      ApiEnvelope<BankAccountRecord>,
      {
        bankName: string;
        accountHolder: string;
        accountNumber: string;
        ifscCode: string;
        upiId: string;
        isPrimary?: boolean;
      }
    >({
      query: (body) => ({
        url: "/banks",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Banks"],
    }),

    setPrimaryBank: builder.mutation<ApiEnvelope<BankAccountRecord>, string>({
      query: (id) => ({
        url: `/banks/${id}/primary`,
        method: "PATCH",
      }),
      invalidatesTags: ["Banks"],
    }),

    deleteBank: builder.mutation<ApiEnvelope<null>, string>({
      query: (id) => ({
        url: `/banks/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Banks"],
    }),
  }),
});

export const {
  useGetBanksQuery,
  useAddBankMutation,
  useSetPrimaryBankMutation,
  useDeleteBankMutation,
} = bankApi;
