import type { Metadata } from "next";
import OpenPreview from "./OpenPreview";

export const metadata: Metadata = { title: "Private preview", robots: { index: false } };

export default function PreviewPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-neutral-50 px-6">
      <div className="max-w-lg text-center space-y-4">
        <h1 className="text-3xl font-semibold text-neutral-900">Private preview</h1>
        <OpenPreview />
      </div>
    </main>
  );
}
