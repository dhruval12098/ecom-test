import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import FAQ from "@/components/common/FAQ";
import LogoLoop from "@/components/common/LogoLoop";
import ProductCard from "@/components/common/ProductCard";
import CategoryCard from "@/components/home/CategoryCard";
import HeroSlider from "@/components/home/HeroSlider";
import PictureCard from "@/components/home/PictureCard";
import ShopAdvantages from "@/components/home/ShopAdvantages";
import WelcomeSection from "@/components/home/WelcomeSection";
import ReviewCardsSection from "@/components/reviews/ReviewCardsSection";
import { card, section as gap, sectionTitle } from "@/components/ui/styles";
import ApiService from "@/lib/api";
import type { Data } from "@/lib/api/client";
import { allProducts, type Product } from "@/lib/catalog";
import { siteUrl, toJsonLd } from "@/lib/site";

export const revalidate = 60;

const TITLE = "Tulsi | Indian Grocery Store in Ghent";
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description:
    "Shop authentic Indian groceries in Ghent. Spices, grains, snacks, and daily essentials delivered fast with a friendly local experience.",
  alternates: { canonical: "/" }
};

interface Section {
  section_key: string;
  title: string;
  subtitle?: string | null;
  type: "products" | "banner";
  image_url?: string | null;
  link_url?: string | null;
  cta_label?: string | null;
  sort_order?: number;
}

const DEFAULT_SECTIONS: Section[] = [
  { section_key: "top_seller", title: "Our Top Seller", type: "products" },
  { section_key: "best_deal", title: "Best Deals", type: "products" },
  { section_key: "new_arrivals", title: "New Arrivals", type: "products" }
];
/** Cards side by side. A row that is not full stands in the middle, under its title. */
const row = "flex flex-wrap justify-center gap-3 md:gap-4";
const TILE_COLORS = ["#9ca308", "#6b0f6b", "#007a4d", "#8b0000", "#1b0b4f"];

/** The products the admin chose for a section. With a chosen variant, the card shows only that one. */
const pickProducts = (items: Data[], products: Map<number, Product>): Product[] =>
  items.flatMap((item) => {
    const product = products.get(item.product_id ?? item.product?.id);
    if (!product) return [];
    const variant = product.variants.find(({ id }) => Number(id) === Number(item.variant_id));
    return [variant ? { ...product, weight: variant.name || product.weight, mainVariantId: variant.id, variants: [variant] } : product];
  });

const toPairs = <T,>(items: T[]) => Array.from({ length: Math.ceil(items.length / 2) }, (_, index) => items.slice(index * 2, index * 2 + 2));

// Each <Suspense> below becomes clickable on its own, so that a phone is never busy with the whole page at once.
export default async function HomePage() {
  const [slides, offers, categories, meals, definitions, reviews, settings] = await Promise.all([
    ApiService.getHeroSlides(),
    ApiService.getTrends(),
    ApiService.getCategoriesForCards(),
    ApiService.getSpecialCategories(),
    ApiService.getHomepageSectionDefs(),
    ApiService.getPublicReviews({ limit: 9 }),
    ApiService.getSettings()
  ]);

  const chosen: Section[] = definitions.length
    ? [...definitions].sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
    : DEFAULT_SECTIONS;
  const products = allProducts(categories);
  const byId = new Map(products.map((product) => [product.id, product]));
  const sections = await Promise.all(
    chosen.map(async (section) => {
      if (section.type === "banner") return { ...section, products: [] };
      const picked = pickProducts(await ApiService.getHomepageSection(section.section_key), byId);
      return { ...section, products: picked.length ? picked : products.slice(0, 6) };
    })
  );
  const headline = settings?.home_hero_text_enabled ? String(settings.home_hero_h1_text || "").trim() : "";
  const tiles = [
    ...categories.map((category) => ({ ...category, href: `/${category.slug}` })),
    ...meals.map((category) => ({ ...category, href: `/special/${category.slug}` }))
  ];

  return (
    <main className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={toJsonLd({
          "@context": "https://schema.org",
          "@type": "GroceryStore",
          name: settings?.store_name || "Tulsi",
          url: siteUrl,
          image: settings?.logo_url || undefined,
          telephone: settings?.phone || undefined,
          email: settings?.support_email || undefined,
          address: settings?.address || undefined,
          currenciesAccepted: "EUR"
        })}
      />
      <h1 className={headline ? "text-sm sm:text-base lg:text-lg text-center w-full p-5 font-semibold text-green-900" : "sr-only"}>
        {headline || TITLE}
      </h1>
      <HeroSlider
        slides={slides.map((slide: Data) => ({
          id: slide.id,
          imageUrl: slide.image_url,
          mobileImageUrl: slide.mobile_image_url,
          linkUrl: slide.link_url || slide.button_link
        }))}
      />

      {tiles.length > 0 && (
        <section className={gap}>
          <div className="mx-auto max-w-7xl px-4">
            <h2 className={sectionTitle}>Shop By Category</h2>
            <div className={`${row} *:w-[calc((100%-1.5rem)/3)] sm:*:w-[calc((100%-2.25rem)/4)] md:*:w-[calc((100%-4rem)/5)] lg:*:w-[calc((100%-6rem)/7)]`}>
              {tiles.map((tile, index) => (
                <Suspense key={tile.href}>
                  <CategoryCard
                    title={tile.name}
                    href={tile.href}
                    imageUrl={tile.image || tile.image_url}
                    color={TILE_COLORS[index % TILE_COLORS.length]}
                  />
                </Suspense>
              ))}
            </div>
          </div>
        </section>
      )}

      {sections
        .filter((section) => section.type === "banner" || section.products.length)
        .map((section) => (
          <section key={section.section_key} className={`draw-later ${gap}`}>
            <div className="mx-auto max-w-7xl px-4">
              {section.type === "banner" ? (
                <PictureCard
                  title={section.title}
                  text={section.subtitle}
                  action={section.cta_label}
                  imageUrl={section.image_url}
                  href={section.link_url}
                />
              ) : (
                <>
                  <h2 className={sectionTitle}>{section.title}</h2>
                  <div className={`${row} *:w-[calc((100%-0.75rem)/2)] sm:*:w-[calc((100%-1.5rem)/3)] md:*:w-[calc((100%-2rem)/3)] lg:*:w-[calc((100%-3rem)/4)] xl:*:w-[calc((100%-4rem)/5)]`}>
                    {section.products.map((product, index) => (
                      <Suspense key={`${product.id}-${index}`}><ProductCard product={product} /></Suspense>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        ))}

      {offers.length > 0 && (
        <section className={`draw-later bg-gray-50 ${gap}`}>
          <div className="mx-auto max-w-7xl px-4">
            <h2 className={sectionTitle}>Current offers</h2>
            <div className="space-y-3 md:space-y-4">
              {toPairs<Data>(offers).map((pair, line) => (
                <div key={pair[0].id} className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
                  {pair.map((offer, index) => {
                    const isWide = index === line % 2;
                    return (
                      <PictureCard
                        key={offer.id}
                        title={offer.title || ""}
                        text={offer.description}
                        imageUrl={offer.image_url}
                        href={offer.link_url}
                        isSmall={!isWide}
                        className={isWide ? "md:col-span-2" : ""}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

        <section className={`draw-later ${gap}`}>
          <div className="mx-auto max-w-7xl px-4">
            <h2 className={sectionTitle}>
              Customer Reviews
            </h2>
            {reviews.reviews.length > 0 ? (
              <Suspense><ReviewCardsSection reviews={reviews.reviews} mobileSlider={true} /></Suspense>
            ) : (
              <div className="text-center text-sm text-gray-600">
                No reviews yet.
              </div>
            )}
            <div className="mt-4 text-center sm:mt-6">
              <Link
                href="/reviews"
                className="inline-flex items-center justify-center rounded-lg bg-[#266000] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1f4f00] transition-colors"
              >
                View All Reviews
              </Link>
            </div>
          </div>
        </section>

        {/* ================= PARTNERSHIP BRANDS SECTION ================= */}
        <section className={`draw-later ${gap}`}>
          <div className="mx-auto max-w-7xl px-4">
            <h2 className={sectionTitle}>Partnership Brands</h2>
            <div className={`${card} py-5`}>
            <LogoLoop
              logos={[
                { src: "/brands/brahmins-logo.png", name: "Brahmins" },
                { src: "/brands/britannia-logo.svg", name: "Britannia" },
                { src: "/brands/chings-logo.png", name: "Ching's" },
                { src: "/brands/himalaya.png", name: "Himalaya" },
                { src: "/brands/priya-logo.png", name: "Priya" },
                { src: "/brands/maggie.png", name: "Maggi" },
                { src: "/brands/logo.png", name: "Tulsi brand partner" },
                { src: "/brands/annam-logo.webp", name: "Annam" },
                { src: "/brands/parachute-logo.jpg", name: "Parachute" },
              ]}
            />
            </div>
          </div>
        </section>

        <Suspense><ShopAdvantages /></Suspense>

        <Suspense><WelcomeSection /></Suspense>
        <Suspense><FAQ /></Suspense>
    </main>
  );
}
