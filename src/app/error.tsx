"use client";

import { useEffect } from "react";
import { primaryButton } from "@/components/ui";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto max-w-2xl py-10">
      <h1 className="text-3xl font-bold tracking-tight">Something went wrong</h1>
      <p className="mt-3 text-muted">
        The posts service didn&apos;t respond as expected. It&apos;s usually temporary.
      </p>
      <button type="button" className={`${primaryButton} mt-6`} onClick={() => retry()}>
        Try again
      </button>
    </section>
  );
}
