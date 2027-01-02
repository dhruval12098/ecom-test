"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";
import { useConsent } from "@/lib/consent";

/** Google sees who looks at its map and may set cookies, so the map only loads when the visitor allows it. */
export default function ShopMap({ address }: { address: string }) {
  const [isAsked, setIsAsked] = useState(false);
  const isShown = useConsent()?.external || isAsked;
  const query = encodeURIComponent(address);
  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white h-[260px] sm:h-[450px]">
      {isShown ? (
        <iframe
          src={`https://www.google.com/maps?q=${query}&output=embed`}
          className="w-full h-full border-0"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          title={`Map: ${address}`}
        />
      ) : (
        <div className="h-full flex flex-col items-center justify-center gap-4 p-6 text-center bg-[#E7F1E7]">
          <MapPin className="h-10 w-10 text-[#266000]" aria-hidden />
          <p className="font-semibold text-gray-900">{address}</p>
          <button type="button" onClick={() => setIsAsked(true)} className="bg-yellow-500 hover:bg-yellow-600 text-gray-900 px-6 py-3 rounded-xl font-bold">Show the map</button>
          <p className="text-xs text-gray-700 max-w-md">The map comes from Google Maps. Google then receives your IP address and may set cookies.</p>
        </div>
      )}
    </div>
  );
}
