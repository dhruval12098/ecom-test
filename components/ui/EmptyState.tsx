import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { card, mainButton } from "./styles";

/** Shown when a list has nothing in it, with the way to fill it. */
export default function EmptyState({ icon: Icon, title, text, action, href = "/" }: { icon: LucideIcon; title: string; text: string; action?: string; href?: string }) {
  return (
    <div className={`${card} px-6 py-10 text-center md:py-14`}>
      <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-[#266000]/10 text-[#266000]">
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="text-xl font-bold text-gray-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-gray-600">{text}</p>
      {action && <Link href={href} className={`${mainButton} mt-6`}>{action}</Link>}
    </div>
  );
}
