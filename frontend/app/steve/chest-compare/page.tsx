"use client";

import dynamic from "next/dynamic";

const ChestCompareClient = dynamic(() => import("./ChestCompareClient"), {
  ssr: false,
  loading: () => <p className="p-6 text-neutral-200">Loading chest comparison...</p>,
});

export default function ChestComparePage() {
  return <ChestCompareClient />;
}
