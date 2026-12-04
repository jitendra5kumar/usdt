import type { Metadata } from "next";
import "./globals.css";
import StoreProvider from "@/redux/StoreProvider";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "USDT & Rupee Trading Platform",
  description: "Secure, Fast & Reliable Crypto & Rupee Exchange",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#eef2f6] text-slate-900 flex justify-center items-start antialiased selection:bg-orange-500/20 selection:text-orange-700">
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
