"use client";

import React, { useEffect, useRef, useState } from "react";
import { Provider } from "react-redux";
import { usePathname, useRouter } from "next/navigation";
import { makeStore } from "./store";
import { useAppDispatch, useAppSelector } from "./hooks";
import { authApi } from "./api/authApi";
import { clearCredentials, setInitialized } from "./slices/authSlice";

const AUTH_PUBLIC_ROUTES = ["/signin", "/signup"];
const ADMIN_ROUTES = ["/dashboard", "/admin"];
const CALLBACK_PUBLIC_ROUTES = ["/payment-callback"];

function AuthSessionManager({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth
  );
  const hasBootstrapped = useRef(false);

  const isAdminRoute = ADMIN_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isCallbackRoute = CALLBACK_PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isAuthPage = AUTH_PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  const isSwitchAccountFlow =
    typeof window !== "undefined" &&
    pathname === "/signin" &&
    new URLSearchParams(window.location.search).get("switch") === "1";

  useEffect(() => {
    if (hasBootstrapped.current) return;
    hasBootstrapped.current = true;

    dispatch(authApi.endpoints.getMe.initiate())
      .unwrap()
      .catch(() => {
        dispatch(clearCredentials());
      })
      .finally(() => {
        dispatch(setInitialized(true));
      });
  }, [dispatch]);

  useEffect(() => {
    if (!isInitialized || isAdminRoute || isCallbackRoute) return;

    // 1. Not logged in -> do not open home or user pages; redirect to login page (/signin)
    if (!isAuthenticated && !isAuthPage) {
      router.replace("/signin");
      return;
    }

    // 2. Already logged in -> open /home when visiting / or login/signup pages
    if (isAuthenticated && (pathname === "/" || (isAuthPage && !isSwitchAccountFlow))) {
      router.replace("/home");
    }
  }, [
    isInitialized,
    isAuthenticated,
    pathname,
    isAdminRoute,
    isCallbackRoute,
    isAuthPage,
    isSwitchAccountFlow,
    router,
  ]);

  // Admin & gateway iframe callback routes manage their own rendering
  if (isAdminRoute || isCallbackRoute) {
    return <>{children}</>;
  }

  // Prevent flashing Home or Login UI while checking session or redirecting
  const isRedirectingToLogin = isInitialized && !isAuthenticated && !isAuthPage;
  const isRedirectingToHome =
    isInitialized &&
    isAuthenticated &&
    (pathname === "/" || (isAuthPage && !isSwitchAccountFlow));

  if (!isInitialized || isRedirectingToLogin || isRedirectingToHome) {
    return (
      <div className="flex-1 min-h-screen w-full bg-[#f8fafc] flex flex-col items-center justify-center gap-3 select-none">
        <div className="w-10 h-10 rounded-2xl border-3 border-orange-200 border-t-orange-500 animate-spin" />
        <span className="text-xs font-bold text-slate-400 tracking-wide">
          Checking session...
        </span>
      </div>
    );
  }

  return <>{children}</>;
}

export default function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [store] = useState(() => makeStore());

  return (
    <Provider store={store}>
      <AuthSessionManager>{children}</AuthSessionManager>
    </Provider>
  );
}
