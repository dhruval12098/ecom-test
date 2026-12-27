"use client";

import type { MouseEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A picture card that leans a little towards the mouse. */
export const WobbleCard = ({ children, className }: { children: ReactNode; className?: string }) => {
  const lean = (event: MouseEvent<HTMLElement>) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - (left + width / 2)) / 20;
    const y = (event.clientY - (top + height / 2)) / 20;
    event.currentTarget.style.setProperty("--x", `${x}px`);
    event.currentTarget.style.setProperty("--y", `${y}px`);
  };
  const rest = (event: MouseEvent<HTMLElement>) => event.currentTarget.removeAttribute("style");

  return (
    <div
      onMouseMove={lean}
      onMouseLeave={rest}
      className={cn(
        "group relative mx-auto w-full overflow-hidden rounded-2xl bg-gray-900 shadow-lg transition-transform duration-100 ease-out motion-safe:[transform:translate3d(var(--x,0),var(--y,0),0)]",
        className
      )}
    >
      <div className="h-full transition-transform duration-100 ease-out motion-safe:group-hover:[transform:translate3d(calc(var(--x,0px)*-1),calc(var(--y,0px)*-1),0)_scale(1.03)]">
        {children}
      </div>
    </div>
  );
};
