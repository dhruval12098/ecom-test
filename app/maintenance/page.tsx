import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { API_BASE_URL } from "@/lib/api/client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "We’ll be right back", robots: { index: false } };

const MESSAGE = "We are performing scheduled maintenance. Please check back soon.";

const readSettings = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/settings`, { cache: "no-store" });
    return response.ok ? (await response.json())?.data : null;
  } catch {
    return null;
  }
};

export default async function MaintenancePage() {
  const settings = await readSettings();
  if (settings && ![true, 1, "1", "true"].includes(settings.maintenance_enabled)) redirect("/");
  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-50 px-6">
      <div className="max-w-lg text-center space-y-4">
        <h1 className="text-3xl font-semibold text-neutral-900">We’ll be right back</h1>
        <Image src="/brands/maintenance.webp" alt="" width={320} height={260} unoptimized priority className="mx-auto" />
        <p className="text-neutral-600">{settings?.maintenance_message || MESSAGE}</p>
        <p className="text-sm text-neutral-600">Thanks for your patience.</p>
      </div>
    </main>
  );
}
