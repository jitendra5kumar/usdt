import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { clearCredentials, setCredentials } from "@/redux/slices/authSlice";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api/v1";

const TOKEN_STORAGE_KEY = "usdtweb_access_token";

export const tokenStorage = {
  get: (): string | null => {
    if (typeof window === "undefined") return null;
    try {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string | null) => {
    if (typeof window === "undefined") return;
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  },
};

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as { auth?: { accessToken?: string | null } };
    const token = state?.auth?.accessToken || tokenStorage.get();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  const url = typeof args === "string" ? args : args.url;
  const isAuthAttempt =
    url.includes("/auth/login") ||
    url.includes("/auth/register") ||
    url.includes("/auth/refresh") ||
    url.includes("/auth/send-otp");

  if (result.error && result.error.status === 401 && !isAuthAttempt) {
    const refreshResult = await rawBaseQuery(
      { url: "/auth/refresh", method: "POST" },
      api,
      extraOptions
    );

    const refreshData = refreshResult.data as
      | { success?: boolean; data?: { user: unknown; accessToken: string } }
      | undefined;

    if (refreshData?.success && refreshData.data) {
      api.dispatch(
        setCredentials({
          user: refreshData.data.user as never,
          accessToken: refreshData.data.accessToken,
        })
      );
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(clearCredentials());
    }
  }

  return result;
};

export const extractErrorMessage = (
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  if (!err || typeof err !== "object") return fallback;
  if ("data" in err && err.data && typeof err.data === "object") {
    const dataObj = err.data as { message?: string };
    if (typeof dataObj.message === "string" && dataObj.message.trim()) {
      return dataObj.message;
    }
  }
  if ("message" in err && typeof (err as { message?: string }).message === "string") {
    return (err as { message: string }).message;
  }
  return fallback;
};
