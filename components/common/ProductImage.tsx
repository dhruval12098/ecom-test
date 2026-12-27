"use client";

import { useState } from "react";
import { fitPicture } from "@/lib/pictures";
import { cn } from "@/lib/utils";

interface Props {
  src?: string | null;
  alt: string;
  /** How wide the picture is shown, as in the "sizes" of an img. */
  sizes: string;
  eager?: boolean;
  className?: string;
}

/** A picture that fills its box. When the small version fails, the original is tried, and then the shop's own placeholder. */
export default function ProductImage({ src, alt, sizes, eager = false, className }: Props) {
  const [failed, setFailed] = useState<{ src: string; times: number } | null>(null);
  const small = fitPicture(src, sizes);
  const choices = [...(small ? [small] : []), ...(src ? [{ src }] : []), { src: "/placeholder.svg" }];
  const step = failed && failed.src === src ? failed.times : 0;
  const tryNext = () => src && step < choices.length - 1 && setFailed({ src, times: step + 1 });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // Another element for another file, so that the state of the failed one is gone.
      key={step}
      {...choices[step]}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      // A picture that failed before this code ran has no size.
      ref={(image) => {
        if (image?.complete && !image.naturalWidth) tryNext();
      }}
      onError={tryNext}
      className={cn("object-cover w-full h-full", className)}
    />
  );
}
