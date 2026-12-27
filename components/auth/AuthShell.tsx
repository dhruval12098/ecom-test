import Image from "next/image";
import type { ReactNode } from "react";

/** The picture on the left and the form on the right, for everything about logging in. */
export default function AuthShell({ title, intro, welcome, back, children }: { title: string; intro: string; welcome?: [string, string, string]; back?: ReactNode; children: ReactNode }) {
  return (
    <main className="min-h-screen bg-white py-8">
      <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] max-w-6xl mx-auto gap-8 px-4">
        <div className="w-full lg:w-1/2 px-2 lg:px-6">
          <div className="h-full rounded-3xl relative overflow-hidden">
            <Image src="/logo/login.webp" alt="" fill priority sizes="(min-width: 1024px) 550px, 100vw" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/40 to-black/80" />
            {welcome && (
              <div className="relative h-full p-8 md:p-12 flex flex-col justify-between text-white">
                <div aria-hidden className="text-4xl md:text-5xl">✽</div>
                <div>
                  <p className="text-base md:text-lg mb-3">{welcome[0]}</p>
                  <p className="text-2xl md:text-3xl font-bold leading-tight">{welcome[1]}<br />{welcome[2]}</p>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="w-full lg:w-1/2 flex items-center justify-center px-2 lg:px-8">
          <div className="w-full max-w-md">
            {back}
            <h1 className="text-3xl md:text-4xl font-bold text-black mb-2 md:mb-3">{title}</h1>
            <p className="text-gray-600 mb-6 md:mb-8">{intro}</p>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
