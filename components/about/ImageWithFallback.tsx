"use client";

import { useState } from "react";
import { fitPicture } from "@/lib/pictures";

/** Fills its frame. Without a picture, or when it cannot be loaded, the frame shows a text instead. "sizes" is how wide it is shown. */
export default function ImageWithFallback({ src, alt, fallback, sizes, eager = false }: { src: string; alt: string; fallback: string; sizes: string; eager?: boolean }) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src) {
    return (
      <div className="grid h-full w-full place-items-center bg-[#266000]/10 text-4xl font-bold text-[#266000]" aria-hidden>
        {fallback}
      </div>
    );
  }
  return (
    // The address comes from the admin and can be on any site.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...(fitPicture(src, sizes) ?? { src })}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      className="h-full w-full object-cover"
      // A picture that failed before this code ran has no size.
      ref={(image) => {
        if (image?.complete && !image.naturalWidth) setFailed(src);
      }}
      onError={() => setFailed(src)}
    />
  );
}
