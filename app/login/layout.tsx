import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("Login");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
