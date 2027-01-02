import Image from "next/image";

/** Brand logos that slide by without end. It stands still for people who asked their device for less movement. */
export default function LogoLoop({ logos }: { logos: { src: string; name: string }[] }) {
  return (
    <div className="logo-loop overflow-clip">
      <ul className="logo-loop-track flex w-max items-center">
        {/* The second half is a copy that makes the loop seamless. */}
        {[...logos, ...logos].map(({ src, name }, index) => (
          <li key={index} aria-hidden={index >= logos.length || undefined} className="mx-6 shrink-0 md:mx-10">
            <Image src={src} alt={index < logos.length ? name : ""} width={200} height={72} className="h-12 w-auto max-w-[200px] object-contain md:h-16" unoptimized={src.endsWith(".svg")} />
          </li>
        ))}
      </ul>
    </div>
  );
}
