import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("Guest Orders");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
