"use client";

import { usePathname, useSearchParams } from "next/navigation";

/** A thin line along the top whenever another page opens. The key starts the animation again. */
export default function RouteLoader() {
  return <div key={`${usePathname()}?${useSearchParams()}`} className="route-progress" aria-hidden />;
}
