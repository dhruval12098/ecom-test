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
    <Link href={href} className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-colors hover:border-gray-400">
      <div className="aspect-square w-full overflow-hidden" style={{ backgroundColor: color }}>
        {imageUrl && <ProductImage src={imageUrl} alt="" sizes="(max-width: 639px) 33vw, 200px" className="transition-transform duration-300 motion-safe:group-hover:scale-105" />}
      </div>
      <h3 className="my-auto line-clamp-2 px-2 py-2.5 text-center text-xs font-semibold leading-tight text-gray-900 sm:text-sm">{title}</h3>
    </Link>
  );
}
