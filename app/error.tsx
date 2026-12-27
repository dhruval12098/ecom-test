"use client";

import Link from "next/link";

/** Shown instead of a page that failed. The menu and the cart keep working. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 text-center bg-gray-50">
      <h1 className="text-3xl font-bold text-gray-900">Something went wrong</h1>
      <p className="max-w-md text-gray-600">This page could not be shown. Your cart is safe. Please try again in a moment.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg font-medium">Try again</button>
        <Link href="/" className="border border-gray-400 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-white">Back to Home</Link>
      </div>
    </main>
  );
}
