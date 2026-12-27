import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("My Account");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
