import Link from "next/link";
import ProductImage from "@/components/common/ProductImage";

interface Props {
  title: string;
  href: string;
  imageUrl?: string | null;
  color: string;
}

export default function CategoryCard({ title, href, imageUrl, color }: Props) {
  return (
    <Link href={href} className="w-full max-w-[185px] mx-auto h-32 sm:h-44 md:h-56 bg-gray-200 rounded-md overflow-hidden flex flex-col">
      <div className="w-full flex-1 min-h-[70%] rounded-md overflow-hidden" style={{ backgroundColor: color }}>
        {imageUrl && <ProductImage src={imageUrl} alt="" sizes="(max-width: 639px) 25vw, 185px" className="rounded-md" />}
      </div>
      <div className="px-2 sm:px-2.5 pt-1.5 pb-2 text-center">
        <h3 className="text-black font-bold text-[10px] sm:text-xs md:text-sm leading-tight line-clamp-2">{title}</h3>
      </div>
    </Link>
  );
}
