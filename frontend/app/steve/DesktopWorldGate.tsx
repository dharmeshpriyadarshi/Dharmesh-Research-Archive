"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

const WorldPreview = dynamic(
  () => import("./world-preview/WorldPreview"),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="py-12 text-center text-neutral-300">
        Preparing Soulwitch&apos;s World...
      </p>
    ),
  }
);

export default function DesktopWorldGate() {
  const [supported, setSupported] = useState<boolean | null>(null);

  useEffect(() => {
    const query = window.matchMedia(
      "(min-width: 1200px) and (hover: hover) and (pointer: fine)"
    );

    const update = () => setSupported(query.matches);

    update();
    query.addEventListener("change", update);

    return () => query.removeEventListener("change", update);
  }, []);

  if (supported === null) {
    return (
      <p role="status" className="py-12 text-center text-neutral-400">
        Checking device compatibility...
      </p>
    );
  }

  if (!supported) {
    return (
      <section
        aria-labelledby="desktop-required"
        className="mx-auto my-12 max-w-2xl border border-neutral-700 bg-neutral-900 px-6 py-14 text-center text-neutral-100"
      >
        <h2 id="desktop-required" className="text-2xl font-bold">
          Soulwitch&apos;s World is best explored on desktop.
        </h2>

        <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-neutral-300">
          This interactive experience requires a desktop or laptop
          with a keyboard and mouse, and a browser window at least
          1200 pixels wide.
        </p>

        <p className="mt-4 text-sm text-neutral-400">
          The complete research portfolio is still available.
        </p>

        <Link
          href="/"
          prefetch={false}
          className="mt-8 inline-flex min-h-11 items-center border border-neutral-500 px-5 py-3 font-mono text-sm text-neutral-100 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          The Non-Steve Way
        </Link>
      </section>
    );
  }

  return <WorldPreview />;
}
