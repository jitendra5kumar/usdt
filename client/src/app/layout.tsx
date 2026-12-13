import type { Metadata } from "next";
import "./globals.css";
import StoreProvider from "@/redux/StoreProvider";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "YayaPay — Smart Rupee & USDT Exchange",
  description: "Secure, Fast & Reliable Crypto & Rupee Exchange",
  icons: {
    icon: "/logo.jpg",
    apple: "/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://rynpp.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://rynpp.com" />
      </head>
      <body className="min-h-screen bg-[#eef2f6] text-slate-900 flex justify-center items-start antialiased selection:bg-orange-500/20 selection:text-orange-700">
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
