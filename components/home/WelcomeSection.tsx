import { section } from "@/components/ui/styles";

const WelcomeSection = () => (
  <section className={`draw-later ${section}`}>
    <div className="mx-auto max-w-4xl space-y-3 px-4 text-center leading-relaxed text-gray-700 sm:text-lg">
      <h2 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">Tulsi — Belgium-based Indian grocery store</h2>
      <p>
        Welcome to Tulsi Indian Grocery Store, your trusted destination for authentic Indian groceries in Ghent. Visit our physical store in Ghent or shop online from a wide selection of more than 500 products including spices, basmati rice, snacks and traditional Indian ingredients.
      </p>
      <p>
        Our mission is to bring the real taste of India to your kitchen with high-quality products and a friendly shopping experience. We offer fast delivery directly to your door in selected areas, making it easy and convenient to enjoy authentic Indian groceries at home.
      </p>
    </div>
  </section>
);

export default WelcomeSection;
