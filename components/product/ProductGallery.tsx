"use client";

import { type MouseEvent, useState } from "react";
import ProductImage from "@/components/common/ProductImage";
import { card } from "@/components/ui/styles";

/** The pictures of a product. On a large screen the mouse shows a part of the picture enlarged. */
export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [chosen, setChosen] = useState(0);
  const [spot, setSpot] = useState<string | null>(null);

  const follow = ({ currentTarget, clientX, clientY }: MouseEvent) => {
    const box = currentTarget.getBoundingClientRect();
    setSpot(`${((clientX - box.left) / box.width) * 100}% ${((clientY - box.top) / box.height) * 100}%`);
  };

  return (
    <div className="space-y-3 relative">
      <div className={`${card} overflow-hidden`}>
        <div className="aspect-square bg-white relative cursor-crosshair" onMouseMove={follow} onMouseLeave={() => setSpot(null)}>
          <ProductImage src={images[chosen]} alt={name} sizes="(max-width: 767px) 100vw, 600px" eager />
        </div>
      </div>

      {spot && images[chosen] && (
        <div
          aria-hidden
          className="hidden lg:block absolute top-0 left-full ml-6 w-[600px] max-w-[90%] h-80 rounded-2xl border border-gray-200 shadow-xl bg-white z-50 pointer-events-none"
          style={{ backgroundImage: `url(${JSON.stringify(images[chosen])})`, backgroundSize: "300%", backgroundPosition: spot, backgroundRepeat: "no-repeat" }}
        />
      )}

      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.slice(0, 5).map((image, index) => (
            <button
              key={image}
              type="button"
              aria-label={`Show picture ${index + 1}`}
              aria-pressed={chosen === index}
              onClick={() => setChosen(index)}
              className={`h-16 w-16 overflow-hidden rounded-xl border bg-white transition-colors ${chosen === index ? "border-[#266000] ring-1 ring-[#266000]" : "border-gray-200 hover:border-gray-400"}`}
            >
              <ProductImage src={image} alt="" sizes="64px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
