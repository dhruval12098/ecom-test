/** When a meal can be ordered. The same rules as mealProblem in Backend/services/pricingService.js. */
export interface MealDates {
  preorder_only?: boolean | null;
  order_start_date?: string | null;
  order_end_date?: string | null;
  cutoff_time?: string | null;
  available_days?: string[] | null;
  pickup_day?: string | null;
  pickup_time?: string | null;
}
export interface MealWindow {
  state: "soon" | "open" | "wrong-day" | "closed";
  /** The moment the state changes, when that is known. */
  until: Date | null;
}

const ZONE = "Europe/Brussels";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** How far the shop's clock is ahead of UTC. It changes in March and October. */
const offsetAt = (moment: number) => {
  const text = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONE, dateStyle: "short", timeStyle: "medium" }).format(moment);
  return Date.parse(`${text.replace(" ", "T")}Z`) - Math.floor(moment / 1000) * 1000;
};

/** A day and a time on the shop's clock as a moment, or null when the text is not a day. */
export const shopMoment = (day?: string | null, minutes = 0): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}/.test(day || "")) return null;
  const asUtc = Date.parse(`${day!.slice(0, 10)}T00:00:00Z`) + minutes * 60_000;
  return Number.isNaN(asUtc) ? null : new Date(asUtc - offsetAt(asUtc - HOUR));
};

/** "17:30", "17:30:00" or "5:30 PM" as minutes after midnight. */
export const readMinutes = (time?: string | null): number | null => {
  const [, hours, minutes, half] = (time || "").trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(am|pm)?$/i) ?? [];
  if (!hours) return null;
  const hour = half ? (Number(hours) % 12) + (half.toLowerCase() === "pm" ? 12 : 0) : Number(hours);
  return hour * 60 + Number(minutes || 0);
};

export const mealWindow = (meal: MealDates, now: Date): MealWindow => {
  const start = shopMoment(meal.order_start_date);
  if (start && now < start) return { state: "soon", until: start };

  const cutoff = meal.preorder_only ? readMinutes(meal.cutoff_time) : null;
  // The server still accepts an order in the minute of the cutoff itself.
  const end = shopMoment(meal.order_end_date, cutoff === null ? 24 * 60 : cutoff + 1);
  if (end && now >= end) return { state: "closed", until: null };

  const days = (meal.available_days || []).map((day) => day.trim().slice(0, 3).toLowerCase());
  const today = now.toLocaleDateString("en-GB", { timeZone: ZONE, weekday: "short" }).toLowerCase();
  if (days.length && !days.includes(today)) return { state: "wrong-day", until: null };
  return { state: "open", until: end };
};

export const showDay = (moment: Date) => moment.toLocaleDateString("en-GB", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric" });
export const showTime = (moment: Date) => moment.toLocaleTimeString("en-GB", { timeZone: ZONE, hour: "2-digit", minute: "2-digit" });

/** "Pickup: 5 Jan 2027 after 17:00". Without a pickup day it is the day after ordering closes. */
export const pickupText = (meal: MealDates) => {
  const last = shopMoment(meal.order_end_date, 12 * 60);
  const day = shopMoment(meal.pickup_day, 12 * 60) ?? (last && new Date(last.getTime() + DAY));
  if (!day) return null;
  const minutes = readMinutes(meal.pickup_time);
  const time = minutes === null ? meal.pickup_time?.trim() : `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return `Pickup: ${showDay(day)}${time ? ` after ${time}` : ""}`;
};

export const countdown = (until: Date, now: Date) => {
  const seconds = Math.max(0, Math.floor((until.getTime() - now.getTime()) / 1000));
  return `${Math.floor(seconds / 86_400)}d ${Math.floor((seconds % 86_400) / 3600)}h ${Math.floor((seconds % 3600) / 60)}m ${seconds % 60}s left`;
};
