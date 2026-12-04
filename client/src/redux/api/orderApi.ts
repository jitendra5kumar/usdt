import { apiSlice, type ApiEnvelope } from "./apiSlice";

export interface MarketOverview {
  usdt: {
    binancePriceInr: number;
    platformPriceInr: number;
    bonusPerUsdtInr: number;
    profitPercent: number;
    trc20Address: string;
    validityMinutes: number;
  };
  inr: {
    rewardRateRange: string;
    samplePay: number;
    sampleReceive: number;
  };
}

export interface InrPackageItem {
  _id: string;
  amount: number;
  income: number;
  percent: number;
  totalReturn: number;
  paymentMethod: string;
  isActive: boolean;
}

export interface BuyOrderRecord {
  _id: string;
  orderNumber: string;
  type: "INR" | "USDT";
  amount: number;
  inrEquivalent: number;
  rate: number;
  income: number;
  percent: number;
  totalReturn: number;
  depositAddress?: string | null;
  utrOrTxHash?: string | null;
  status: "Confirming" | "Completed" | "Cancel";
  expiresAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
}

export const orderApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getMarketOverview: builder.query<ApiEnvelope<MarketOverview>, void>({
      query: () => "/orders/market",
      providesTags: ["Market"],
    }),

    getPackages: builder.query<ApiEnvelope<InrPackageItem[]>, string | void>({
      query: (range) =>
        range && range !== "All"
          ? `/orders/packages?range=${encodeURIComponent(range)}`
          : "/orders/packages",
      providesTags: ["Packages"],
    }),

    getBuyOrders: builder.query<
      ApiEnvelope<BuyOrderRecord[]>,
      {
        status?: "All" | "Confirming" | "Completed" | "Cancel";
        type?: "All" | "INR" | "USDT";
        search?: string;
        page?: number;
        limit?: number;
      } | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.status && params.status !== "All") {
          searchParams.set("status", params.status);
        }
        if (params?.type && params.type !== "All") {
          searchParams.set("type", params.type);
        }
        if (params?.search) {
          searchParams.set("search", params.search);
        }
        if (params?.page) {
          searchParams.set("page", String(params.page));
        }
        if (params?.limit) {
          searchParams.set("limit", String(params.limit));
        }
        const qs = searchParams.toString();
        return qs ? `/orders/buy?${qs}` : "/orders/buy";
      },
      providesTags: ["BuyOrders"],
    }),

    buyInr: builder.mutation<
      ApiEnvelope<BuyOrderRecord>,
      {
        packageId?: string;
        amount?: number;
        percent?: number;
        paymentMethod?: string;
        utrOrTxHash?: string;
      }
    >({
      query: (body) => ({
        url: "/orders/buy-inr",
        method: "POST",
        body,
      }),
      invalidatesTags: ["BuyOrders", "Wallet", "Stats", "DailyBonus"],
    }),

    buyUsdt: builder.mutation<
      ApiEnvelope<BuyOrderRecord>,
      { usdtAmount: number; utrOrTxHash?: string }
    >({
      query: (body) => ({
        url: "/orders/buy-usdt",
        method: "POST",
        body,
      }),
      invalidatesTags: ["BuyOrders", "Wallet", "Stats", "DailyBonus"],
    }),

    cancelBuyOrder: builder.mutation<ApiEnvelope<BuyOrderRecord>, string>({
      query: (orderId) => ({
        url: `/orders/buy/${orderId}/cancel`,
        method: "PATCH",
      }),
      invalidatesTags: ["BuyOrders"],
    }),

    confirmBuyOrder: builder.mutation<
      ApiEnvelope<BuyOrderRecord>,
      { orderId: string; utrOrTxHash?: string }
    >({
      query: ({ orderId, utrOrTxHash }) => ({
        url: `/orders/buy/${orderId}/confirm`,
        method: "PATCH",
        body: utrOrTxHash ? { utrOrTxHash } : {},
      }),
      invalidatesTags: [
        "BuyOrders",
        "User",
        "Wallet",
        "Stats",
        "Quota",
        "NewbieBonus",
        "DailyBonus",
        "Team",
      ],
    }),
  }),
});

export const {
  useGetMarketOverviewQuery,
  useGetPackagesQuery,
  useGetBuyOrdersQuery,
  useBuyInrMutation,
  useBuyUsdtMutation,
  useCancelBuyOrderMutation,
  useConfirmBuyOrderMutation,
} = orderApi;
