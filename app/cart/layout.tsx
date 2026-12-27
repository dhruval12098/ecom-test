import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("Your Cart");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
