import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Compass,
  Heart,
} from "lucide-react";
import StorefrontHeader from "@/components/storefront-header";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "Discover the thinking behind AURELIS — a more considered way to explore style, living, and everyday essentials.",
};

const principles = [
  {
    number: "01",
    icon: Compass,
    title: "Discovery with intention.",
    description:
      "We believe finding something special should feel effortless. Every category opens a door to a different part of everyday life.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "The details matter.",
    description:
      "From the things you wear to the objects around you, the little details can make an ordinary day feel different.",
  },
  {
    number: "03",
    icon: Heart,
    title: "Made for real life.",
    description:
      "A considered experience should never feel out of reach. We bring together choices designed to belong in everyday life.",
  },
];

const worlds = [
  {
    number: "01",
    name: "Personal style",
    description: "Pieces that express who you are.",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1100&q=85",
    href: "/categories/fashion-accessories",
  },
  {
    number: "02",
    name: "Modern living",
    description: "Thoughtful touches for your space.",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85",
    href: "/categories/home-living",
  },
  {
    number: "03",
    name: "Everyday essentials",
    description: "The little things that make a difference.",
    image:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1100&q=85",
    href: "/categories/lifestyle-essentials",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f4ed] text-[#470d20]">
      <StorefrontHeader />

      {/* HERO */}
      <section className="relative flex min-h-[680px] items-center overflow-hidden bg-[#250711] text-[#f1e8d8] sm:min-h-[760px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              "linear-gradient(90deg, rgba(35,5,15,.92) 0%, rgba(35,5,15,.72) 48%, rgba(35,5,15,.18) 100%), url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2200&q=90')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#250711]/70 via-transparent to-[#250711]/20" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-6 py-36 sm:px-10 lg:px-24">
          <div className="max-w-[850px]">
            <div className="mb-9 flex items-center gap-4">
              <span className="h-px w-10 bg-[#b9a58a]" />
              <p className="font-mono text-[10px] tracking-[0.22em] text-[#e1cdb2]">
                THE STORY OF AURELIS
              </p>
            </div>

            <h1 className="font-serif text-[clamp(4rem,10vw,9rem)] leading-[0.88] font-normal tracking-[-0.055em]">
              Beyond
              <br />
              ordinary.
              <span className="mt-3 block font-normal italic text-[#d2bea5]">
                Within reach.
              </span>
            </h1>

            <p className="mt-10 max-w-[450px] text-sm leading-7 text-[#eee3d6] sm:text-base">
              AURELIS was built around a simple idea: the things you discover
              should bring something meaningful to the way you live.
            </p>

            <div className="mt-12 flex flex-wrap items-center gap-6">
              <Link
                href="/collections"
                className="group inline-flex min-h-[52px] items-center gap-8 rounded-full bg-[#f1e8d8] px-7 py-4 text-[10px] tracking-[0.16em] !text-[#470d20] uppercase transition-colors hover:bg-[#d2bea5] hover:!text-[#350817]"
              >
                Explore our world
                <ArrowUpRight
                  size={16}
                  className="!text-[#470d20] transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </Link>

              <span className="font-mono text-[9px] tracking-[0.16em] text-[#e1cdb2]">
                A DIFFERENT KIND OF DISCOVERY
              </span>
            </div>
          </div>
        </div>

        <div className="absolute right-8 bottom-10 hidden items-center gap-4 font-mono text-[9px] tracking-[0.18em] text-[#e1cdb2] lg:flex">
          <span>01</span>
          <span className="h-px w-12 bg-[#b9a58a]/70" />
          <span>THE AURELIS PERSPECTIVE</span>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="border-b border-[#470d20]/10 bg-[#f1e8d8] px-6 py-24 sm:px-10 lg:px-24 lg:py-32">
        <div className="mx-auto grid max-w-[1400px] gap-12 md:grid-cols-[0.8fr_1.5fr] md:items-start">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#80645c]">
              01 / THE BEGINNING
            </p>
            <span className="mt-6 block h-px w-12 bg-[#b9a58a]" />
          </div>

          <div>
            <h2 className="max-w-[900px] font-serif text-4xl leading-[1.08] tracking-[-0.04em] text-[#470d20] sm:text-5xl lg:text-7xl">
              Not just things you need.
              <span className="italic"> Things worth discovering.</span>
            </h2>

            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              <p className="text-sm leading-7 text-[#594943]">
                We believe shopping can be more than a search for something you
                need. It can be an opportunity to find something unexpected,
                something useful, or something that simply feels right.
              </p>

              <p className="text-sm leading-7 text-[#594943]">
                That belief is at the heart of AURELIS. A place where personal
                style, technology, home, beauty, and everyday essentials come
                together in one considered world.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND PHILOSOPHY */}
      <section className="grid bg-[#350817] text-[#f1e8d8] lg:grid-cols-2">
        <div className="relative min-h-[430px] overflow-hidden sm:min-h-[560px] lg:min-h-[700px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1400&q=85"
            alt="Editorial fashion photography representing personal expression"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#250711]/40 to-transparent" />
        </div>

        <div className="flex items-center px-7 py-20 sm:px-14 lg:px-20 lg:py-28">
          <div className="max-w-[540px]">
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#d2bea5]">
              02 / WHAT WE BELIEVE
            </p>

            <h2 className="mt-8 font-serif text-5xl leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              A little less ordinary.
              <span className="mt-3 block italic text-[#d2bea5]">
                A lot more you.
              </span>
            </h2>

            <p className="mt-9 text-sm leading-7 text-[#e3d9cc]">
              The right choice is not simply about what something does. It is
              also about how it fits into your life, how it makes you feel, and
              the small difference it can make to an ordinary day.
            </p>

            <p className="mt-5 text-sm leading-7 text-[#e3d9cc]">
              We want AURELIS to be a place where that kind of discovery feels
              natural — where exploring is part of the experience.
            </p>
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="bg-[#f8f4ed] px-6 py-24 sm:px-10 lg:px-24 lg:py-32">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-14 max-w-[700px]">
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#80645c]">
              03 / OUR PERSPECTIVE
            </p>

            <h2 className="mt-5 font-serif text-4xl leading-tight tracking-[-0.04em] sm:text-6xl">
              What makes the experience.
            </h2>

            <p className="mt-5 max-w-[480px] text-sm leading-7 text-[#594943]">
              A few simple ideas shape the way we think about everything AURELIS
              brings together.
            </p>
          </div>

          <div className="grid border-t border-[#470d20]/15 md:grid-cols-3">
            {principles.map((item, index) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.number}
                  className={`group border-b border-[#470d20]/15 py-9 md:border-b-0 md:py-10 md:pr-8 ${
                    index !== 0 ? "md:border-l md:pl-8" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.15em] text-[#80645c]">
                      / {item.number}
                    </span>
                    <Icon
                      size={20}
                      strokeWidth={1.4}
                      className="text-[#80645c] transition-transform duration-300 group-hover:-translate-y-1 group-hover:text-[#64152f]"
                    />
                  </div>

                  <h3 className="mt-12 font-serif text-3xl leading-tight text-[#470d20]">
                    {item.title}
                  </h3>

                  <p className="mt-5 max-w-[330px] text-sm leading-7 text-[#594943]">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* THE WORLD OF AURELIS */}
      <section className="bg-[#f1e8d8] px-6 py-24 sm:px-10 lg:px-24 lg:py-32">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[10px] tracking-[0.2em] text-[#80645c]">
                04 / EXPLORE THE POSSIBILITIES
              </p>

              <h2 className="mt-5 font-serif text-4xl tracking-[-0.04em] sm:text-6xl">
                One world. Many discoveries.
              </h2>
            </div>

            <Link
              href="/collections"
              className="group inline-flex items-center gap-3 self-start pb-2 text-[10px] tracking-[0.14em] text-[#470d20] uppercase transition-colors hover:text-[#64152f] sm:self-auto"
            >
              Explore all collections
              <ArrowUpRight
                size={16}
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {worlds.map((world) => (
              <Link
                key={world.number}
                href={world.href}
                className="group min-w-0"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#e8dece]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={world.image}
                    alt={world.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0b]/65 via-transparent to-transparent" />

                  <span className="absolute top-5 left-5 font-mono text-[10px] tracking-[0.15em] text-white">
                    / {world.number}
                  </span>

                  <span className="absolute right-5 bottom-5 flex h-11 w-11 items-center justify-center rounded-full bg-[#f1e8d8] text-[#470d20] transition-transform duration-300 group-hover:rotate-45">
                    <ArrowUpRight size={18} />
                  </span>
                </div>

                <h3 className="mt-5 font-serif text-3xl text-[#470d20] transition-colors group-hover:text-[#64152f]">
                  {world.name}
                </h3>

                <p className="mt-2 text-sm text-[#594943]">
                  {world.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING STATEMENT */}
      <section className="relative overflow-hidden bg-[#350817] px-6 py-28 text-center text-[#f1e8d8] sm:px-10 lg:py-36">
        <div className="absolute top-1/2 left-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d2bea5]/10" />
        <div className="absolute top-1/2 left-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto max-w-[850px]">
          <p className="font-mono text-[10px] tracking-[0.22em] text-[#d2bea5]">
            THE AURELIS PROMISE
          </p>

          <h2 className="mt-8 font-serif text-5xl leading-[1.04] tracking-[-0.045em] sm:text-7xl lg:text-8xl">
            Beyond ordinary.
            <span className="mt-3 block italic text-[#d2bea5]">
              Within reach.
            </span>
          </h2>

          <p className="mx-auto mt-8 max-w-[470px] text-sm leading-7 text-[#e3d9cc]">
            We&apos;re here to make every discovery feel a little more
            meaningful. And this is only the beginning.
          </p>

          <Link
            href="/shop"
            className="group mt-11 inline-flex items-center gap-8 rounded-full bg-[#f1e8d8] px-8 py-4 text-[10px] tracking-[0.16em] !text-[#470d20] uppercase transition-colors hover:bg-[#d2bea5] hover:!text-[#350817]"
          >
            Discover AURELIS
            <ArrowRight
              size={16}
              className="!text-[#470d20] transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
      </section>
    </main>
  );
}
