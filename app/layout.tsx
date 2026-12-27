import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { CartProvider } from "@/contexts/CartContext";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import ConditionalChrome from "@/components/layout/ConditionalChrome";
import RouteLoader from "@/components/ui/RouteLoader";
import { Suspense } from "react";
import ApiService from "@/lib/api";
import { siteUrl } from "@/lib/site";
import { HIDE_ANSWERED } from "@/lib/consent-script";

const jakarta = localFont({ src: "./fonts/PlusJakartaSans.woff2", weight: "200 800", variable: "--font-jakarta" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tulsi | Indian Grocery Store",
    template: "%s | Tulsi",
  },

  description:
    "Tulsi is your trusted Indian grocery store offering fresh vegetables, spices, grains, and daily essentials delivered to your doorstep.",

  openGraph: {
    title: "Tulsi | Indian Grocery Store",
    description:
      "Shop authentic Indian groceries, fresh produce, and daily essentials at Tulsi.",
    url: "/",
    siteName: "Tulsi",
    type: "website",
  },

  robots: {
    index: true,
    follow: true,
  },

  icons: {
    icon: "/favicon.ico",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const menu = await ApiService.getMenu();

  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <body
        className="antialiased"
        suppressHydrationWarning
      >
        <script dangerouslySetInnerHTML={{ __html: HIDE_ANSWERED }} />
        <noscript><style>{".cookie-question{display:none}"}</style></noscript>
        <AuthProvider>
          <CartProvider>
            <Suspense fallback={null}>
              <RouteLoader />
            </Suspense>
            <ConditionalChrome menu={menu}>{children}</ConditionalChrome>
            <Toaster />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
