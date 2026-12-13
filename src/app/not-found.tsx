import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <main className="relative flex min-h-[85vh] items-center justify-center overflow-hidden bg-[#f8f4ed] px-5 pt-36 pb-24 text-[#470d20] sm:px-8 sm:pt-40">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -right-32 h-[420px] w-[420px] rounded-full bg-[#e8dece]/60 blur-3xl"
      />

      <div className="relative z-10 mx-auto w-full max-w-3xl text-center">
        <p className="font-mono text-[10px] tracking-[0.25em] text-[#79534f] uppercase">
          AURELIS / PAGE NOT FOUND
        </p>

        <div className="mt-10">
          <span className="font-serif text-[clamp(110px,25vw,220px)] leading-[0.8] tracking-[-0.09em] text-[#470d20]">
            404
          </span>
        </div>

        <div className="mx-auto mt-10 h-px w-16 bg-[#b9a58a]" />

        <h1 className="mt-8 font-serif text-4xl leading-tight tracking-[-0.04em] text-[#470d20] sm:text-5xl">
          A little off the{" "}
          <span className="italic text-[#79534f]">usual path.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-[#62534d]">
          The page you&apos;re looking for may have moved, or perhaps it was
          never here. Let&apos;s help you find something worth discovering.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#470d20] px-7 py-3 font-mono text-[9px] font-medium tracking-[0.14em] !text-[#f8f4ed] uppercase transition-colors hover:bg-[#64152f] hover:!text-[#f8f4ed] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20]"
          >
            <ArrowLeft size={14} />
            Return home
          </Link>

          <Link
            href="/shop"
            className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-[#470d20]/20 bg-transparent px-7 py-3 font-mono text-[9px] font-medium tracking-[0.14em] !text-[#470d20] uppercase transition-colors hover:border-[#470d20] hover:bg-[#470d20]/5 hover:!text-[#470d20] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20]"
          >
            Explore the shop
            <ArrowUpRight
              size={14}
              className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
        </div>

        <p className="mt-14 font-serif text-lg italic text-[#8b705e]">
          Beyond Ordinary, Within Reach.
        </p>
      </div>
    </main>
  );
}
