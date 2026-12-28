"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { type TouchEvent, useEffect, useRef, useState } from "react";
import { fitPicture } from "@/lib/pictures";

export type HeroSlide = {
  id: number;
  imageUrl: string;
  mobileImageUrl?: string | null;
  linkUrl?: string | null;
};

const ARROW =
  "absolute top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/70 hover:bg-white/90 backdrop-blur flex items-center justify-center shadow-md transition text-gray-900";

/** The picture as small as the screen allows. When that version fails, the original. */
function SlidePicture({ slide, alt, isFirst }: { slide: HeroSlide; alt: string; isFirst: boolean }) {
  const [isOriginal, setIsOriginal] = useState(false);
  const fit = (src: string) => (isOriginal ? null : fitPicture(src, "98vw"));
  const { mobileImageUrl } = slide;
  return (
    <picture key={String(isOriginal)}>
      {mobileImageUrl && <source media="(max-width: 639px), (max-width: 1100px) and (orientation: portrait)" srcSet={fit(mobileImageUrl)?.srcSet ?? mobileImageUrl} sizes="98vw" />}
      <img
        {...(fit(slide.imageUrl) ?? { src: slide.imageUrl })}
        alt={alt}
        fetchPriority={isFirst ? "high" : "low"}
        ref={(image) => {
          if (image?.complete && !image.naturalWidth && !isOriginal) setIsOriginal(true);
        }}
        onError={() => setIsOriginal(true)}
        className="w-full h-full object-cover"
      />
    </picture>
  );
}

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  // Only the first picture loads with the page. The others follow when the page is ready.
  const [isReady, setIsReady] = useState(false);
  const touchStart = useRef(0);
  const count = slides.length;
  const move = (step: number) => setActive((now) => (now + step + count) % count);

  useEffect(() => {
    const timer = setTimeout(() => setIsReady(true));
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (count < 2 || isPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((now) => (now + 1) % count), 5000);
    return () => clearInterval(timer);
  }, [count, isPaused, active]);

  if (!count) return null;

  const onTouchEnd = (event: TouchEvent) => {
    const distance = event.changedTouches[0].clientX - touchStart.current;
    if (count > 1 && Math.abs(distance) >= 50) move(distance > 0 ? -1 : 1);
  };

  return (
    <section
      aria-label="Offers"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="w-full min-h-[70vh] sm:h-screen flex flex-col justify-center items-center bg-white"
    >
      <div
        className="relative w-[98%] h-[70vh] sm:h-[90%] mt-3 sm:mt-0 rounded-2xl sm:rounded-[28px] overflow-hidden bg-gray-100"
        onTouchStart={(event) => (touchStart.current = event.touches[0].clientX)}
        onTouchEnd={onTouchEnd}
      >
        {slides.map((slide, index) => {
          const isActive = index === active;
          const picture = (isReady || index === 0) && (
            <SlidePicture slide={slide} alt={`Offer ${index + 1}`} isFirst={index === 0} />
          );
          return (
            <div
              key={slide.id}
              inert={!isActive || undefined}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${isActive ? "opacity-100" : "opacity-0"}`}
            >
              {slide.linkUrl ? <Link href={slide.linkUrl} className="block w-full h-full">{picture}</Link> : picture}
            </div>
          );
        })}
        {count > 1 && (
          <>
            <button type="button" aria-label="Previous banner" onClick={() => move(-1)} className={`${ARROW} left-3 sm:left-5`}>
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" aria-label="Next banner" onClick={() => move(1)} className={`${ARROW} right-3 sm:right-5`}>
              <ChevronRight aria-hidden />
            </button>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="mt-4 flex items-center">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show banner ${index + 1}`}
              aria-current={index === active || undefined}
              onClick={() => setActive(index)}
              className="p-2"
            >
              <span className={`block h-2 rounded-full transition-all duration-300 ${index === active ? "w-10 bg-gray-600" : "w-2 bg-gray-400"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
