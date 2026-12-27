"use client";

import { type MouseEvent, useState } from "react";
import ProductImage from "@/components/common/ProductImage";

/** The pictures of a product. On a large screen the mouse shows a part of the picture enlarged. */
export default function ProductGallery({ images, name, isInStock }: { images: string[]; name: string; isInStock: boolean }) {
  const [chosen, setChosen] = useState(0);
  const [spot, setSpot] = useState<string | null>(null);

  const follow = ({ currentTarget, clientX, clientY }: MouseEvent) => {
    const box = currentTarget.getBoundingClientRect();
    setSpot(`${((clientX - box.left) / box.width) * 100}% ${((clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div className="space-y-3 relative">
      <div className="relative rounded-2xl overflow-hidden shadow-lg w-full md:w-[85%] mx-auto">
        <span className={`absolute top-4 left-0 z-10 px-3 py-1 rounded-r-md text-xs font-medium text-white ${isInStock ? "bg-green-700" : "bg-red-700"}`}>
          {isInStock ? "Available in stock" : "Out of stock"}
        </span>
        <div className="aspect-square bg-white relative cursor-crosshair" onMouseMove={follow} onMouseLeave={() => setSpot(null)}>
          <ProductImage src={images[chosen]} alt={name} sizes="(max-width: 767px) 100vw, 600px" eager />
        </div>
      </div>

      {spot && images[chosen] && (
        <div
          aria-hidden
          className="hidden lg:block absolute top-0 left-full ml-6 w-[600px] max-w-[90%] h-80 rounded-2xl border-4 border-gray-200 shadow-2xl bg-white z-50 pointer-events-none"
          style={{ backgroundImage: `url(${JSON.stringify(images[chosen])})`, backgroundSize: "300%", backgroundPosition: spot, backgroundRepeat: "no-repeat" }}
        />
      )}

      {images.length > 1 && (
        <div className="flex gap-2 justify-center w-full md:w-[85%] mx-auto">
          {images.slice(0, 5).map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Show picture ${index + 1}`}
              aria-pressed={chosen === index}
              onClick={() => setChosen(index)}
              className={`w-12 h-12 rounded-lg overflow-hidden transition-all ${chosen === index ? "ring-2 ring-green-600 scale-105" : "bg-gray-100 opacity-60 hover:opacity-100"}`}
            >
              <ProductImage src={image} alt="" sizes="48px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
