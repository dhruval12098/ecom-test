import type { SavedAddress } from "@/lib/checkout";

export default function AddressLines({ address }: { address: SavedAddress }) {
  return (
    <address className="min-w-0 break-words text-sm not-italic leading-6 text-gray-600">
      <span className="block font-semibold text-gray-900">{address.full_name}</span>
      {[address.street, address.house, address.apartment].filter(Boolean).join(", ")}
      <br />
      {[address.postal_code, address.city].filter(Boolean).join(" ")}
      {address.region && `, ${address.region}`}
      <br />
      {address.country}
      {address.phone && <><br />{address.phone}</>}
    </address>
  );
}
