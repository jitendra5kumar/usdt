import { apiSlice, type ApiEnvelope } from "./apiSlice";

export interface SponsoredMemberItem {
  id: string;
  uid: string;
  username: string;
  level: 1 | 2 | 3;
  joinedAt: string;
  commissionContributed: number;
}

export interface TeamDashboardData {
  uid: string;
  inviteCode: string;
  totalMembers: number;
  totalCommission: number;
  todayCommission: number;
  yesterdayCommission: number;
  tiers: {
    level1: { count: number; commission: number; rebatePercent: number };
    level2: { count: number; commission: number; rebatePercent: number };
    level3: { count: number; commission: number; rebatePercent: number };
  };
  sponsoredMembers: SponsoredMemberItem[];
}

export const teamApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getTeamDashboard: builder.query<
      ApiEnvelope<TeamDashboardData>,
      { page?: number; limit?: number } | void
    >({
      query: (params) => {
        const page = params?.page || 1;
        const limit = params?.limit || 20;
        return `/team/dashboard?page=${page}&limit=${limit}`;
      },
      providesTags: ["Team"],
    }),
  }),
});

export const { useGetTeamDashboardQuery } = teamApi;
