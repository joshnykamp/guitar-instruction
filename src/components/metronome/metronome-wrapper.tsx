"use client";

import dynamic from "next/dynamic";

// Dynamic import with ssr: false must live in a Client Component.
// This wrapper exists so the Server Component practice/page.tsx can
// include the metronome without triggering the Next.js turbopack
// "ssr: false not allowed in Server Components" error.
const MetronomeClient = dynamic(
  () =>
    import("@/components/metronome/metronome-client").then((m) => ({
      default: m.MetronomeClient,
    })),
  { ssr: false }
);

export function MetronomeWrapper() {
  return <MetronomeClient />;
}
