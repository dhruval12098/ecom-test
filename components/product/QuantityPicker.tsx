"use client";

import { useState } from "react";
import { toast } from "sonner";

type Props = {
  /** What was chosen; 0 when the field is empty or wrong. */
  quantity: number;
  onChange: (quantity: number) => void;
  most: number;
  reason: string;
  /** The order limit of a meal. With a limit, a customer can also type a number. */
  limit: number | null;
};
const field = "h-10 rounded-lg border border-gray-400 bg-white px-3 text-sm";
const step = "w-11 h-11 flex items-center justify-center hover:bg-gray-100 rounded-xl transition-colors text-lg font-bold disabled:opacity-40";

export default function QuantityPicker({ quantity, onChange, most, reason, limit }: Props) {
  const [isBulk, setIsBulk] = useState(false);
  const [typed, setTyped] = useState("");

  const type = (text: string) => {
    const value = Number(text);
    setTyped(text);
    onChange(Number.isInteger(value) && value >= 1 && value <= most ? value : 0);
  };
  const more = () => {
    if (quantity < most) onChange(quantity + 1);
    if (quantity + 1 >= most) toast.info("Maximum reached", { description: reason });
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold text-gray-900 text-sm">Quantity</h2>
        {limit !== null && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#266000]"
              checked={isBulk}
              onChange={(event) => {
                setIsBulk(event.target.checked);
                setTyped("");
                onChange(event.target.checked ? 0 : 1);
              }}
            />
            Order in bulk
          </label>
        )}
      </div>
      {isBulk && limit !== null ? (
        <>
          <div className="flex items-center gap-2">
            <select aria-label="Bulk quantity" className={field} value={quantity || ""} onChange={(event) => type(event.target.value)}>
              <option value="">Select qty</option>
              {Array.from({ length: Math.min(most, 10) }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
              {quantity > 10 && quantity !== most && <option value={quantity}>{quantity}</option>}
              {most > 10 && <option value={most}>{most} (max)</option>}
            </select>
            <input
              type="number"
              aria-label="Other quantity"
              min={1}
              max={most}
              placeholder={`Custom (max ${most})`}
              className={`${field} w-36`}
              value={typed}
              onChange={(event) => type(event.target.value)}
            />
          </div>
          {!quantity && <p role="status" className="mt-2 text-xs text-red-700">Bulk quantity must be between 1 and {most}.</p>}
        </>
      ) : (
        <div className="inline-flex items-center rounded-xl border border-gray-300 bg-white">
          <button type="button" aria-label="Less" disabled={quantity <= 1} onClick={() => onChange(quantity - 1)} className={step}>-</button>
          <span aria-live="polite" className="w-12 text-center font-semibold text-base">{quantity}</span>
          <button type="button" aria-label="More" onClick={more} className={step}>+</button>
        </div>
      )}
    </div>
  );
}
