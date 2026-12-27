import type { Metadata } from "next";

/** Title of a page that only means something to one customer: search engines leave it out. */
export const privatePage = (title: string): Metadata => ({ title, robots: { index: false, follow: false } });
