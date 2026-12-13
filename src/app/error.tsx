"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AURELIS application error:", error);
  }, [error]);

  return (
    <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-[#f8f4ed] px-5 pt-36 pb-24 text-[#470d20] sm:px-8 sm:pt-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-32 h-[420px] w-[420px] rounded-full bg-[#e8dece]/60 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-2xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[#470d20]/15 bg-[#f1e8d8] text-[#470d20]">
          <AlertCircle size={27} strokeWidth={1.4} />
        </div>

        <p className="mt-8 font-mono text-[10px] tracking-[0.25em] text-[#79534f] uppercase">
          AURELIS / SOMETHING WENT WRONG
        </p>

        <h1 className="mt-7 font-serif text-4xl leading-tight tracking-[-0.04em] text-[#470d20] sm:text-5xl">
          A momentary{" "}
          <span className="italic text-[#79534f]">interruption.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#62534d]">
          Something unexpected happened while loading this page. Your experience
          matters to us. Please try again.
        </p>

        {error.digest && (
          <p className="mt-5 font-mono text-[9px] tracking-[0.12em] text-[#79534f]">
            REFERENCE: {error.digest}
          </p>
        )}

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#470d20] px-7 py-3 font-mono text-[9px] font-medium tracking-[0.14em] !text-[#f8f4ed] uppercase transition-colors hover:bg-[#64152f] hover:!text-[#f8f4ed] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20]"
          >
            <RefreshCw
              size={14}
              className="transition-transform duration-500 group-hover:rotate-180"
            />
            Try again
          </button>

          <Link
            href="/"
            className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-[#470d20]/20 bg-transparent px-7 py-3 font-mono text-[9px] font-medium tracking-[0.14em] !text-[#470d20] uppercase transition-colors hover:border-[#470d20] hover:bg-[#470d20]/5 hover:!text-[#470d20] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20]"
          >
            <ArrowLeft size={14} />
            Return home
          </Link>
        </div>

        <p className="mt-14 font-serif text-lg italic text-[#8b705e]">
          Beyond Ordinary, Within Reach.
        </p>
      </div>
    </main>
  );
}
