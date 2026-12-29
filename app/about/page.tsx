import { Heart, Leaf, Shield, Truck } from "lucide-react";
import Link from "next/link";
import ApiService from "@/lib/api";
import { card, mainButton, plainButton } from "@/components/ui/styles";
import ImageWithFallback from "@/components/about/ImageWithFallback";

export const revalidate = 60;
export const metadata = {
  title: { absolute: "About Tulsi | Indian Grocery Store in Ghent" },
  alternates: { canonical: "/about" },
  description:
    "Learn about Tulsi, our story, founders, and commitment to authentic Indian groceries in Ghent. Fresh products, trusted suppliers, and friendly service."
};

type Person = { name: string; role: string; image: string; bio: string };

const VALUES = [
  { icon: Leaf, title: "Quality First", text: "We source only the freshest and highest quality products from trusted suppliers" },
  { icon: Heart, title: "Community Focused", text: "Supporting local farmers and producers while building lasting relationships" },
  { icon: Shield, title: "Trust & Transparency", text: "Providing clear information about our products and sourcing practices" },
  { icon: Truck, title: "Fast Delivery", text: "Ensuring your fresh products reach you quickly and in perfect condition" }
];
const NUMBERS = [
  ["18+", "Local Suppliers Partnered"],
  ["1,200+", "Orders Delivered Fresh"],
  ["600+", "Repeat Weekly Customers"],
  ["24+", "Neighborhood Jobs Created"]
];
const wide = "mx-auto max-w-6xl px-5 sm:px-6";
const title = "text-2xl font-bold tracking-tight text-gray-900 md:text-4xl";

const defaultStory = {
  description: `Tulsi is a Belgium-based Indian grocery store in Ghent, created to bring the real taste of India to your kitchen. 
        From spices and basmati rice to snacks and traditional ingredients, we curate a wide range of authentic products for everyday cooking.
        
        What began as a small local shop has grown into a trusted online destination so families across Belgium can access familiar staples with ease. 
        Our focus is freshness, fair pricing, and a friendly shopping experience.
        
        Today, Tulsi partners with reliable suppliers and regional distributors to keep shelves stocked and deliveries quick, while maintaining the care 
        and attention you expect from a neighborhood store.`,
  image: ""
};

export default async function AboutPage() {
  const [story, founderRows, teamRows] = await Promise.all([
    ApiService.getAboutStory(),
    ApiService.getFounders(),
    ApiService.getLeadership()
  ]);
  const storyContent: typeof defaultStory = {
    description: story?.description || defaultStory.description,
    image: story?.image_url || defaultStory.image
  };
  const founders = founderRows.map((row: Record<string, string | null>): Person => ({
    name: row.name || "", role: row.role || "", image: row.image_url || "", bio: row.bio || ""
  }));
  const team = teamRows.map((row: Record<string, string | null>): Person => ({
    name: row.name || "", role: row.title || "", image: row.image_url || "", bio: row.description || ""
  }));

  return (
    <main className="fade-in bg-white">
      <section className={`${wide} grid grid-cols-1 items-center gap-10 py-10 md:py-16 lg:grid-cols-2 lg:gap-16`}>
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 md:text-6xl">About Tulsi</h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-gray-600 md:text-lg">
            Tulsi is a Belgium-based Indian grocery store in Ghent, offering authentic Indian essentials and a friendly shopping experience.
            Shop in-store or online for spices, grains, snacks, and daily staples you trust.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className={`${mainButton} px-7 py-3.5`}>Start Shopping</Link>
            <Link href="/contact" className={`${plainButton} px-7 py-3.5`}>Contact Us</Link>
          </div>
        </div>
        <div className="aspect-[4/3] overflow-hidden rounded-3xl bg-gray-100">
          <ImageWithFallback src={storyContent.image} alt="Our Story" fallback="Tulsi" sizes="(min-width: 1024px) 560px, 100vw" eager />
        </div>
      </section>

      <section className="bg-gray-50 py-14 md:py-20">
        <div className={`${wide} grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16`}>
          <h2 className={title}>Our Story</h2>
          <div className="space-y-5 text-base leading-relaxed text-gray-700 md:text-lg">
            {storyContent.description.split(/\r?\n\s*\r?\n/).filter((paragraph) => paragraph.trim()).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
      </section>

      <section className={`${wide} py-14 md:py-20`}>
        <h2 className={title}>Our Core Values</h2>
        <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title: name, text }) => (
            <li key={name}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#266000]/10 text-[#266000]"><Icon className="h-6 w-6" aria-hidden /></span>
              <h3 className="mt-4 text-lg font-bold text-gray-900">{name}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {founders.length > 0 && (
        <section className="bg-gray-50 py-14 md:py-20">
          <div className={wide}>
            <h2 className={title}>Meet Our {founders.length === 1 ? "Founder" : "Founders"}</h2>
            <ul className={`mt-10 grid grid-cols-1 gap-6 ${founders.length > 1 ? "lg:grid-cols-2" : ""}`}>
              {founders.map((founder: Person, index: number) => (
                <li key={index} className={`${card} flex flex-col overflow-hidden sm:flex-row`}>
                  <div className="aspect-square w-full shrink-0 sm:aspect-auto sm:min-h-64 sm:w-64">
                    <ImageWithFallback src={founder.image} alt="" fallback={founder.name.charAt(0)} sizes="(min-width: 640px) 256px, 100vw" />
                  </div>
                  <div className="self-center p-6 sm:p-8">
                    <h3 className="text-xl font-bold text-gray-900 md:text-2xl">{founder.name}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#266000]">{founder.role}</p>
                    <p className="mt-4 max-w-xl leading-relaxed text-gray-600">{founder.bio}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {team.length > 0 && (
        <section className={`${wide} py-14 md:py-20`}>
          <h2 className={title}>Our Leadership Team</h2>
          <ul className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {team.map((member: Person, index: number) => (
              <li key={index} className="flex gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl">
                  <ImageWithFallback src={member.image} alt="" fallback={member.name.charAt(0)} sizes="80px" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-gray-900">{member.name}</h3>
                  <p className="text-sm font-semibold text-[#266000]">{member.role}</p>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{member.bio}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={`${wide} py-14 md:py-20`}>
        <div className="rounded-3xl bg-[#266000] px-6 py-10 text-white md:px-12 md:py-14">
          <h2 className="text-2xl font-bold tracking-tight md:text-4xl">Our Impact</h2>
          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {NUMBERS.map(([number, text]) => (
              <div key={text} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-sm text-green-100">{text}</dt>
                <dd className="text-3xl font-bold md:text-5xl">{number}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </main>
  );
}
