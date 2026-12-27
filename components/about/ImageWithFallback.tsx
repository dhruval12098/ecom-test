"use client";

import { useState } from "react";

/** Fills its frame. Without a picture, or when it cannot be loaded, the frame shows a text instead. */
export default function ImageWithFallback({ src, alt, fallback }: { src: string; alt: string; fallback: string }) {
  const [failed, setFailed] = useState("");
  if (!src || failed === src) {
    return (
      <div className="grid h-full w-full place-items-center bg-gray-100 text-4xl font-semibold text-gray-600" aria-hidden>
        {fallback}
      </div>
    );
  }
  return (
    // The address comes from the admin and can be on any site.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setFailed(src)} />
  );
}
