import { privatePage } from "@/lib/page-info";

export const metadata = privatePage("Forgot Password");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
