import Image from 'next/image';
import { card, section } from '@/components/ui/styles';
import { FaLeaf, FaTruck, FaTags } from 'react-icons/fa';

const advantages = [
  {
    id: 1,
    icon: <FaLeaf className="text-xl" />,
    title: 'Fresh & authentic Indian groceries',
    description: 'High-quality products from trusted brands',
  },
  {
    id: 2,
    icon: <FaTruck className="text-xl" />,
    title: 'Fast delivery in Ghent',
    description: 'Same-day or next-day delivery available',
  },
  {
    id: 3,
    icon: <FaTags className="text-xl" />,
    title: 'Weekly deals & special offers',
    description: 'Save more on your favorite products',
  },
  {
    id: 4,
    icon: <FaLeaf className="text-xl" />,
    title: 'Fresh homemade meals (Tulsi Rasoi)',
    description: 'Ready-to-eat authentic Indian dishes',
  },
];

const ShopAdvantages = () => (
  <section className={`draw-later ${section}`}>
    <div className="mx-auto max-w-7xl px-4">
      <div className={`${card} grid grid-cols-1 overflow-hidden lg:grid-cols-2`}>
        <div className="p-5 sm:p-8">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Why shop at Tulsi Grocery?</h2>
          <p className="mt-1 text-gray-600">Authentic Indian groceries delivered fast in Ghent</p>
          <ul className="mt-5 space-y-4 border-t border-gray-200 pt-5">
            {advantages.map((item) => (
              <li key={item.id} className="flex items-start gap-3">
                <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#266000]/10 text-[#266000]">{item.icon}</span>
                <div>
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-sm text-gray-600">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative aspect-[4/3] bg-gray-100 sm:aspect-[2/1] lg:aspect-auto">
          <Image fill sizes="(min-width: 1024px) 640px, 100vw" src="/brands/discover.webp" alt="Indian grocery store and fresh products" className="object-cover" />
        </div>
      </div>
    </div>
  </section>
);

export default ShopAdvantages;
