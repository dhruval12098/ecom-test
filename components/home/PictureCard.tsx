import Link from "next/link";
import ProductImage from "@/components/common/ProductImage";
import { WobbleCard } from "@/components/ui/wobble-card";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  text?: string | null;
  action?: string | null;
  imageUrl?: string | null;
  href?: string | null;
  isSmall?: boolean;
  className?: string;
}

/** A wide picture with a title, used for home page banners and offers. */
export default function PictureCard({ title, text, action, imageUrl, href, isSmall = false, className }: Props) {
  const card = (
    <WobbleCard className="h-44 sm:h-52 md:h-64">
      {imageUrl && <ProductImage src={imageUrl} alt="" sizes="(max-width: 1280px) 100vw, 1216px" className="absolute inset-0" />}
      <div className="absolute inset-0 bg-linear-to-br from-black/95 via-black/70 to-transparent" />
      <div className={cn("absolute top-0 left-0 z-10 p-5 md:p-6", isSmall ? "max-w-64" : "max-w-lg")}>
        <h3 className={cn("font-bold text-white mb-2", isSmall ? "text-xl" : "text-2xl md:text-3xl")}>{title}</h3>
        {text && <p className="text-slate-200 text-sm mb-3">{text}</p>}
        {action && <div className="text-white text-sm font-semibold underline">{action}</div>}
      </div>
    </WobbleCard>
  );
  if (!href) return <div className={className}>{card}</div>;
  // Link also handles addresses of other websites.
  return <Link href={href} className={cn("block", className)}>{card}</Link>;
}
