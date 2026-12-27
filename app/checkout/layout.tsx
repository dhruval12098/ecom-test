import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("Checkout");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
