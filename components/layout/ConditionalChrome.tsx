"use client";

import { usePathname } from "next/navigation";
import SiteChrome from "@/components/layout/SiteChrome";
import type { ShopMenu } from "@/components/layout/Header";

export default function ConditionalChrome({
  children,
  menu,
}: {
  children: React.ReactNode;
  menu: ShopMenu;
}) {
  const pathname = usePathname();
  if (pathname === "/maintenance" || pathname === "/preview") {
    return <>{children}</>;
  }
  return <SiteChrome menu={menu}>{children}</SiteChrome>;
}
