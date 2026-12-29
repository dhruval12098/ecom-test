import { STATUS_STYLES, statusLabel } from "@/lib/orders";

export default function StatusPill({ status }: { status?: string | null }) {
  const label = statusLabel(status);
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[label] ?? "border-gray-200 bg-gray-50 text-gray-700"}`}>
      {label}
    </span>
  );
}
