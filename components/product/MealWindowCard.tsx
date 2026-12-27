"use client";

import { countdown, type MealDates, mealWindow, pickupText, showDay, showTime } from "@/lib/meal-window";
import { useNow } from "@/lib/useNow";

const TEXT = {
  soon: { status: "Ordering opens soon", badge: "Opens in" },
  open: { status: "Ordering open now", badge: "Order within" },
  "wrong-day": { status: "Not available today", badge: "Available on" },
  closed: { status: "Ordering closed", badge: "Order window" }
};

/** Until when a meal can be ordered, with a clock that counts down. */
export default function MealWindowCard({ meal }: { meal: MealDates }) {
  const now = useNow(1000);
  const { state, until } = mealWindow(meal, now ?? new Date(0));
  const text = now ? TEXT[state] : { status: "Ordering", badge: "Order window" };
  const pickup = pickupText(meal);
  const left = !now ? "—" : until ? countdown(until, now) : state === "open" ? "No cutoff time set" : state === "wrong-day" ? meal.available_days?.join(", ") : "Closed";

  return (
    <div className={`rounded-xl border px-4 py-3 text-sm flex items-start justify-between gap-4 ${state === "open" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide">{text.status}</p>
        {pickup && <p className="mt-1 text-xs">{pickup}</p>}
      </div>
      <div className="text-right">
        <span className="inline-flex rounded-full border border-current/20 bg-white/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">{text.badge}</span>
        <p className="mt-1 text-sm font-semibold">{left}</p>
        {now && state === "open" && until && <p className="mt-1 text-xs">Order before: {showDay(until)} {showTime(until)}</p>}
      </div>
    </div>
  );
}
