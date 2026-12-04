import { apiSlice, type ApiEnvelope } from "./apiSlice";
import {
  clearCredentials,
  setCredentials,
  type UserProfile,
} from "@/redux/slices/authSlice";

export interface SendOtpResponse {
  mobileNumber: string;
  purpose: string;
  expiresInSeconds: number;
  devOtp?: string;
}

export interface AuthSuccessPayload {
  user: UserProfile;
  accessToken: string;
}

export interface MePayload {
  user: UserProfile;
  tcoinBalance: number;
  usdtBalance: number;
  totalEarnings: number;
  todayProfit: number;
}

export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    sendOtp: builder.mutation<
      ApiEnvelope<SendOtpResponse>,
      {
        mobileNumber?: string;
        purpose: "signup" | "login" | "change_password" | "reset_password";
      }
    >({
      query: (body) => ({
        url: "/auth/send-otp",
        method: "POST",
        body,
      }),
    }),

    register: builder.mutation<
      ApiEnvelope<AuthSuccessPayload>,
      {
        mobileNumber: string;
        password: string;
        confirmPassword: string;
        invitationCode?: string;
        otp: string;
      }
    >({
      query: (body) => ({
        url: "/auth/register",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              setCredentials({
                user: data.data.user,
                accessToken: data.data.accessToken,
                todayProfit: 0,
              })
            );
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["User", "Wallet", "Quota", "Team", "NewbieBonus"],
    }),

    login: builder.mutation<
      ApiEnvelope<AuthSuccessPayload>,
      {
        mobileNumber: string;
        password: string;
        otp: string;
      }
    >({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              setCredentials({
                user: data.data.user,
                accessToken: data.data.accessToken,
              })
            );
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: [
        "User",
        "Wallet",
        "Stats",
        "Quota",
        "BuyOrders",
        "Banks",
        "Withdrawals",
        "NewbieBonus",
        "DailyBonus",
        "Team",
      ],
    }),

    logout: builder.mutation<ApiEnvelope<null>, void>({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } finally {
          dispatch(clearCredentials());
          dispatch(apiSlice.util.resetApiState());
        }
      },
    }),

    getMe: builder.query<ApiEnvelope<MePayload>, void>({
      query: () => "/auth/me",
      providesTags: ["User", "Wallet"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              setCredentials({
                user: data.data.user,
                todayProfit: data.data.todayProfit,
              })
            );
          }
        } catch {
          // Unauthenticated state handled by caller / session initializer
        }
      },
    }),

    changePassword: builder.mutation<
      ApiEnvelope<AuthSuccessPayload>,
      {
        newPassword: string;
        confirmNewPassword: string;
        otp: string;
      }
    >({
      query: (body) => ({
        url: "/auth/change-password",
        method: "PUT",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              setCredentials({
                user: data.data.user,
                accessToken: data.data.accessToken,
              })
            );
          }
        } catch {
          // Handled by caller
        }
      },
    }),

    forgotPassword: builder.mutation<
      ApiEnvelope<SendOtpResponse>,
      { mobileNumber: string }
    >({
      query: (body) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body,
      }),
    }),

    resetPassword: builder.mutation<
      ApiEnvelope<{ mobileNumber: string }>,
      {
        mobileNumber: string;
        otp: string;
        newPassword: string;
        confirmNewPassword: string;
      }
    >({
      query: (body) => ({
        url: "/auth/reset-password",
        method: "POST",
        body,
      }),
    }),
  }),
});

export const {
  useSendOtpMutation,
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useChangePasswordMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
} = authApi;
