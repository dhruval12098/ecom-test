"use client";

import { useState } from "react";
import { fitPicture } from "@/lib/pictures";

/** The logo from the settings. Without one, or when it cannot be loaded, the logo that comes with the shop. */
export default function ShopLogo({ src }: { src?: string | null }) {
  const [step, setStep] = useState(0);
  const small = fitPicture(src, "240px");
  const choices = [...(small ? [small] : []), ...(src ? [{ src }] : []), { src: "/logo/logo.webp" }];
  const tryNext = () => setStep(Math.min(step + 1, choices.length - 1));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={step}
      {...choices[step]}
      alt="Tulsi, home"
      ref={(image) => {
        if (image?.complete && !image.naturalWidth && step < choices.length - 1) tryNext();
      }}
      onError={tryNext}
      className="h-full w-auto"
    />
  );
}
