import { apiSlice, type ApiEnvelope } from "./apiSlice";
import { updateUserState } from "@/redux/slices/authSlice";

export interface NewbieBonusStatus {
  secondsLeft: number;
  eventRecharge: number;
  claimableReward: number;
  bonusAmount: number;
  hasClaimed: boolean;
  completedTasksCount: number;
  totalTasksCount: number;
  starterTasks: {
    setPin: boolean;
    addSupport: boolean;
    joinBot: boolean;
  };
}

export interface DailyBonusTier {
  target: number;
  current: number;
  reward: number;
  unlocked: boolean;
  claimed: boolean;
  progressPercent: number;
}

export interface DailyBonusStatus {
  cycleDate: string;
  resetTimeIst: string;
  inr: {
    depositOrders: number;
    expectedReward: number;
    tiers: DailyBonusTier[];
  };
  usdt: {
    dailyRecharge: number;
    expectedReward: number;
    tiers: DailyBonusTier[];
  };
}

export const bonusApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getNewbieBonus: builder.query<ApiEnvelope<NewbieBonusStatus>, void>({
      query: () => "/bonuses/newbie",
      providesTags: ["NewbieBonus"],
    }),

    claimNewbieBonus: builder.mutation<
      ApiEnvelope<{
        rewardedAmount: number;
        tcoinBalance: number;
        hasClaimed: boolean;
      }>,
      void
    >({
      query: () => ({
        url: "/bonuses/newbie/claim",
        method: "POST",
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              updateUserState({
                tcoinBalance: data.data.tcoinBalance,
                newbieBonusClaimed: true,
              })
            );
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["NewbieBonus", "User", "Wallet", "Stats", "Quota"],
    }),

    getDailyBonus: builder.query<ApiEnvelope<DailyBonusStatus>, void>({
      query: () => "/bonuses/daily",
      providesTags: ["DailyBonus"],
    }),

    claimDailyBonus: builder.mutation<
      ApiEnvelope<{
        currency: "INR" | "USDT";
        rewardedAmount: number;
        inrCredited?: number;
        tcoinBalance: number;
      }>,
      { currency: "INR" | "USDT" }
    >({
      query: (body) => ({
        url: "/bonuses/daily/claim",
        method: "POST",
        body,
      }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          if (data?.data) {
            dispatch(
              updateUserState({ tcoinBalance: data.data.tcoinBalance })
            );
          }
        } catch {
          // Handled by caller
        }
      },
      invalidatesTags: ["DailyBonus", "User", "Wallet", "Stats", "Quota"],
    }),
  }),
});

export const {
  useGetNewbieBonusQuery,
  useClaimNewbieBonusMutation,
  useGetDailyBonusQuery,
  useClaimDailyBonusMutation,
} = bonusApi;
