"use client";

import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const IMAGE_HERO = "/images/hero/aurelis-hero.webp";

export default function HomeHero() {
  const reduceMotion = useReducedMotion();

  const scrollToNextSection = () => {
    document.getElementById("brand-intro")?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <section className="relative isolate flex min-h-[720px] overflow-hidden bg-[#250711] text-[#f8f4ed] sm:min-h-[790px] lg:min-h-[840px]">
      {/* Cinematic campaign image */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-no-repeat"
        style={{
          backgroundImage: `url("${IMAGE_HERO}")`,
          backgroundPosition: "68% center",
        }}
        initial={reduceMotion ? false : { scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{
          duration: reduceMotion ? 0 : 18,
          ease: "easeOut",
        }}
      />

      {/* Image contrast and burgundy atmosphere */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(90deg,rgba(35,5,15,0.94)_0%,rgba(35,5,15,0.82)_20%,rgba(35,5,15,0.30)_52%,rgba(35,5,15,0.04)_100%)]"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(0deg,rgba(25,3,10,0.52)_0%,transparent_28%,rgba(25,3,10,0.12)_100%)]"
      />

      {/* Subtle editorial framing */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-28 bottom-7 border border-[#f1e8d8]/10 sm:inset-x-8 lg:inset-x-12"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-col justify-between px-8 pt-36 pb-9 sm:px-12 sm:pt-40 lg:px-24 lg:pt-44">
        {/* Main editorial content */}
        <div className="flex flex-1 items-center">
          <div className="max-w-[850px]">
            <motion.h1
              className="font-sans text-[clamp(4.1rem,9.5vw,9rem)] leading-[0.86] font-light tracking-[-0.075em] text-[#f8f4ed]"
              initial={reduceMotion ? false : { opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 1,
                delay: 0.3,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              Beyond the
              <span className="mt-1 block font-serif font-normal tracking-[-0.065em] text-[#d2bea5] italic sm:mt-2">
                ordinary.
              </span>
            </motion.h1>

            {/* Single editorial CTA */}
            <motion.div
              className="mt-14 sm:mt-16"
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.9,
                delay: 0.55,
              }}
            >
              <Link
                href="/shop"
                className="group inline-flex items-center gap-3 border-b border-[#d2bea5]/70 pb-2 font-mono text-[10px] font-medium tracking-[0.16em] text-[#f1e8d8] uppercase transition-all duration-300 hover:border-[#f8f4ed] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5]"
              >
                Explore the shop
                <ArrowUpRight
                  size={15}
                  className="text-[#d2bea5] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            </motion.div>
          </div>
        </div>

        {/* Editorial footer */}
        <motion.div
          className="flex items-end justify-between gap-5 border-t border-[#f1e8d8]/20 pt-5"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.85 }}
        >
          <div>
            <p className="font-mono text-[8px] tracking-[0.2em] text-[#e2cdb4] uppercase">
              EDITION 001
            </p>

            <p className="mt-2 font-serif text-sm text-[#f1e8d8]/80 italic sm:text-base">
              Beyond Ordinary, Within Reach.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[#f1e8d8]/75">
            <span className="hidden font-mono text-[8px] tracking-[0.18em] uppercase sm:block">
              Scroll to discover
            </span>

            <button
              type="button"
              onClick={scrollToNextSection}
              aria-label="Scroll to the next section"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#f1e8d8]/35 transition-all duration-300 hover:border-[#d2bea5] hover:bg-[#f1e8d8]/10 hover:text-[#d2bea5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5]"
            >
              <ArrowDown
                size={14}
                className="transition-transform duration-300 hover:translate-y-0.5"
              />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Small edition marker */}
      <div className="absolute top-1/2 right-7 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 lg:flex">
        <span className="h-12 w-px bg-[#d2bea5]/70" />

        <span className="font-mono text-[8px] tracking-[0.2em] text-[#f1e8d8]/80 [writing-mode:vertical-rl]">
          THE AURELIS EXPERIENCE
        </span>

        <span className="h-12 w-px bg-[#d2bea5]/70" />
      </div>
    </section>
  );
}
