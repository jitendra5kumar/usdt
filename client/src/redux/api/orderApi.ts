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
  withdrawal?: {
    minWithdrawalAmountInr: number;
  };
}

export const GAME_PLATFORMS = [
  "1win",
  "Dafabet",
  "1xbet",
  "Mostbet",
  "Reddy anna",
  "Betway",
  "Stake",
  "Bc game",
  "Parimatch",
  "Bdg game",
] as const;

export function getGameBadgeClasses(gameName?: string | null): string {
  const normalized = (gameName || "").trim().toLowerCase();
  switch (normalized) {
    case "1win":
      return "bg-sky-50 text-sky-700 border-sky-200/80";
    case "dafabet":
      return "bg-rose-50 text-rose-700 border-rose-200/80";
    case "1xbet":
      return "bg-blue-50 text-blue-700 border-blue-200/80";
    case "mostbet":
      return "bg-orange-50 text-orange-700 border-orange-200/80";
    case "reddy anna":
      return "bg-amber-50 text-amber-800 border-amber-200/80";
    case "betway":
      return "bg-emerald-50 text-emerald-700 border-emerald-200/80";
    case "stake":
      return "bg-indigo-50 text-indigo-700 border-indigo-200/80";
    case "bc game":
      return "bg-teal-50 text-teal-700 border-teal-200/80";
    case "parimatch":
      return "bg-yellow-50 text-yellow-800 border-yellow-300/80";
    case "bdg game":
      return "bg-purple-50 text-purple-700 border-purple-200/80";
    default:
      return "bg-violet-50 text-violet-700 border-violet-200/80";
  }
}

export interface InrPackageItem {
  _id: string;
  amount: number;
  income: number;
  percent: number;
  totalReturn: number;
  paymentMethod: string;
  gameName?: string;
  expiryMinutes?: number;
  expirySeconds?: number;
  isActive: boolean;
}

export interface BuyOrderRecord {
  _id: string;
  orderNumber: string;
  type: "INR" | "USDT";
  gameName?: string | null;
  amount: number;
  inrEquivalent: number;
  rate: number;
  income: number;
  percent: number;
  totalReturn: number;
  depositAddress?: string | null;
  gatewayOrderId?: string | null;
  paymentUrl?: string | null;
  gatewayError?: string | null;
  payerUpiId?: string | null;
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
      providesTags: [{ type: "BuyOrders", id: "LIST" }],
    }),

    buyInr: builder.mutation<
      ApiEnvelope<BuyOrderRecord>,
      {
        packageId?: string;
        amount?: number;
        percent?: number;
        paymentMethod?: string;
        gameName?: string;
        utrOrTxHash?: string;
      }
    >({
      query: (body) => ({
        url: "/orders/buy-inr",
        method: "POST",
        body,
      }),
      invalidatesTags: [{ type: "BuyOrders", id: "LIST" }],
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
      invalidatesTags: [{ type: "BuyOrders", id: "LIST" }],
    }),

    getBuyOrderById: builder.query<ApiEnvelope<BuyOrderRecord>, string>({
      query: (orderId) => `/orders/buy/${orderId}`,
      providesTags: (_res, _err, orderId) => [
        { type: "BuyOrders", id: orderId },
      ],
    }),

    verifyBuyOrderGateway: builder.mutation<
      ApiEnvelope<{
        order: BuyOrderRecord;
        gatewayStatus: string;
        message: string;
      }>,
      string
    >({
      query: (orderId) => ({
        url: `/orders/buy/${orderId}/verify-gateway`,
        method: "POST",
      }),
      invalidatesTags: (result, _err, orderId) =>
        result?.data?.gatewayStatus === "COMPLETED" ||
        (result?.data?.order && result.data.order.status !== "Confirming")
          ? [
              { type: "BuyOrders", id: "LIST" },
              { type: "BuyOrders", id: orderId },
              "User",
              "Wallet",
              "Stats",
              "Quota",
              "NewbieBonus",
              "DailyBonus",
              "Team",
            ]
          : [],
    }),

    cancelBuyOrder: builder.mutation<ApiEnvelope<BuyOrderRecord>, string>({
      query: (orderId) => ({
        url: `/orders/buy/${orderId}/cancel`,
        method: "PATCH",
      }),
      invalidatesTags: (_res, _err, orderId) => [
        { type: "BuyOrders", id: "LIST" },
        { type: "BuyOrders", id: orderId },
      ],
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
      invalidatesTags: (_res, _err, { orderId }) => [
        { type: "BuyOrders", id: "LIST" },
        { type: "BuyOrders", id: orderId },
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
  useGetBuyOrderByIdQuery,
  useBuyInrMutation,
  useBuyUsdtMutation,
  useVerifyBuyOrderGatewayMutation,
  useCancelBuyOrderMutation,
  useConfirmBuyOrderMutation,
} = orderApi;
