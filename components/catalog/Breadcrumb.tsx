import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { siteUrl, toJsonLd } from "@/lib/site";

export interface Crumb {
  name: string;
  href: string;
}

/** The path to this page, for people and for search engines. The last part is the page itself. */
export default function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  const all = [{ name: "Home", href: "/" }, ...crumbs];
  return (
    <nav aria-label="Breadcrumb" className="bg-white pt-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={toJsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map(({ name, href }, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name,
            item: `${siteUrl}${href}`
          }))
        })}
      />
      <div className="max-w-7xl mx-auto px-4 py-4 border-b border-gray-300">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-600">
          <Link href="/" aria-label="Home" className="hover:text-green-700">
            <Home size={16} aria-hidden />
          </Link>
          {crumbs.map(({ name, href }, index) => (
            <Fragment key={href}>
              <ChevronRight size={16} aria-hidden />
              {index === crumbs.length - 1 ? (
                <span aria-current="page" className="text-gray-900">{name}</span>
              ) : (
                <Link href={href} className="hover:text-green-700">{name}</Link>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </nav>
  );
}
