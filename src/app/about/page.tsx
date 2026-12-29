import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Sparkles,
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
    subtitle: "A reflection of you.",
    description: "Pieces that express who you are.",
    image: "/images/categories/fashion-accessories.jpg",
    href: "/categories/fashion-accessories",
  },
  {
    number: "02",
    name: "Modern living",
    subtitle: "Space to feel at home.",
    description: "Thoughtful touches for your space.",
    image: "/images/categories/home-living.jpg",
    href: "/categories/home-living",
  },
  {
    number: "03",
    name: "Everyday essentials",
    subtitle: "The beauty of the everyday.",
    description: "The little things that make a difference.",
    image: "/images/categories/lifestyle-everyday-essentials.jpg",
    href: "/categories/lifestyle-essentials",
  },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f4ed] text-[#470d20]">
      <StorefrontHeader />

      {/* HERO */}
      <section className="relative flex min-h-[740px] items-center overflow-hidden bg-[#250711] text-[#f8f4ed] sm:min-h-[820px] lg:min-h-[900px]">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: "url('/images/brand/brand-statement-bg.webp')",
          }}
        />

        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(37,7,17,0.94)_0%,rgba(37,7,17,0.76)_43%,rgba(37,7,17,0.16)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(37,7,17,0.75)_0%,transparent_45%,rgba(37,7,17,0.2)_100%)]" />

        <div className="relative z-10 mx-auto w-full max-w-[1600px] px-6 pb-28 pt-40 sm:px-10 sm:pb-32 lg:px-24">
          <div className="max-w-[1050px]">
            <div className="mb-10 flex items-center gap-4 sm:mb-14">
              <p className="font-mono text-[9px] tracking-[0.25em] text-[#e2cfb7] sm:text-[10px]">
                INTRODUCTION TO AURELIS
              </p>
            </div>

            <h1 className="font-serif text-[clamp(4.5rem,11vw,10.5rem)] leading-[0.79] font-normal tracking-[-0.065em]">
              Beyond
              <br />
              ordinary.
              <span className="mt-5 block pl-[8vw] font-normal italic text-[#d2bea5] sm:mt-7">
                Within reach.
              </span>
            </h1>

            <div className="mt-14 flex flex-col gap-9 sm:mt-20 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-[390px] text-[13px] leading-7 text-[#eee3d6] sm:text-sm">
                AURELIS was built around a simple idea: the things you discover
                should bring something meaningful to the way you live.
              </p>

              <Link
                href="/collections"
                className="group inline-flex min-h-[50px] w-fit items-center gap-8 border-b border-[#d2bea5]/60 pb-3 font-mono text-[9px] tracking-[0.17em] text-[#f8f4ed] transition-colors hover:border-[#f8f4ed]"
              >
                EXPLORE OUR WORLD
                <ArrowUpRight
                  size={16}
                  strokeWidth={1.4}
                  className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                />
              </Link>
            </div>
          </div>
        </div>

        <div className="absolute right-7 bottom-9 hidden items-center gap-4 font-mono text-[9px] tracking-[0.18em] text-[#e2cfb7] lg:flex">
          <span>01</span>
          <span className="h-px w-12 bg-[#d2bea5]/60" />
          <span>THE AURELIS PERSPECTIVE</span>
        </div>

        <div className="absolute bottom-9 left-6 font-mono text-[8px] tracking-[0.2em] text-[#e2cfb7]/70 sm:left-10 lg:hidden">
          A DIFFERENT KIND OF DISCOVERY
        </div>
      </section>

      {/* THE BEGINNING */}
      <section className="relative bg-[#f1e8d8] px-6 py-28 sm:px-10 sm:py-36 lg:px-24 lg:py-44">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-14 lg:grid-cols-[0.65fr_2fr] lg:gap-20">
            <div>
              <p className="font-mono text-[9px] tracking-[0.22em] text-[#80645c] sm:text-[10px]">
                01 / THE BEGINNING
              </p>
              <span className="mt-7 block h-px w-12 bg-[#b9a58a]" />
              <p className="mt-5 hidden max-w-[180px] font-serif text-lg leading-snug italic text-[#80645c] lg:block">
                A different perspective on the everyday.
              </p>
            </div>

            <div>
              <h2 className="max-w-[1000px] font-serif text-[clamp(2.8rem,6.5vw,6.3rem)] leading-[0.99] tracking-[-0.055em] text-[#470d20]">
                Not just things you need.
                <span className="block italic text-[#80645c]">
                  Things worth discovering.
                </span>
              </h2>

              <div className="mt-12 grid gap-8 border-t border-[#470d20]/15 pt-8 sm:grid-cols-2 sm:gap-14">
                <p className="text-[13px] leading-7 text-[#594943] sm:text-sm">
                  We believe shopping can be more than a search for something
                  you need. It can be an opportunity to find something
                  unexpected, something useful, or something that simply feels
                  right.
                </p>

                <p className="text-[13px] leading-7 text-[#594943] sm:text-sm">
                  That belief is at the heart of AURELIS. A place where personal
                  style, technology, home, beauty, and everyday essentials come
                  together in one considered world.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PHILOSOPHY */}
      <section className="bg-[#350817] text-[#f8f4ed]">
        <div className="grid lg:min-h-[760px] lg:grid-cols-[1.05fr_0.95fr]">
          <div className="relative isolate min-h-[480px] w-full overflow-hidden bg-[#350817] sm:min-h-[620px] lg:min-h-full">
            <Image
              src="/images/brand/brand-intro-silk.webp"
              alt="Editorial imagery representing the AURELIS philosophy"
              fill
              sizes="(max-width: 1024px) 100vw, 52vw"
              className="object-cover object-center"
            />

            <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#250711]/45 via-transparent to-[#250711]/10" />

            <div className="absolute right-7 bottom-7 left-7 z-20 flex items-center justify-between font-mono text-[8px] tracking-[0.18em] text-white/80 sm:right-10 sm:bottom-10 sm:left-10">
              <span>THE ART OF EVERYDAY LIVING</span>
              <span>02 / 06</span>
            </div>
          </div>

          <div className="flex items-center px-7 py-24 sm:px-12 sm:py-28 lg:px-16 xl:px-24">
            <div className="max-w-[570px]">
              <p className="font-mono text-[9px] tracking-[0.22em] text-[#d2bea5] sm:text-[10px]">
                02 / WHAT WE BELIEVE
              </p>

              <h2 className="mt-10 font-serif text-[clamp(3.4rem,6vw,6rem)] leading-[0.92] tracking-[-0.055em]">
                A little less ordinary.
                <span className="mt-5 block pl-8 italic text-[#d2bea5] sm:pl-14">
                  A lot more you.
                </span>
              </h2>

              <span className="mt-12 block h-px w-16 bg-[#d2bea5]/60" />

              <p className="mt-9 max-w-[430px] text-[13px] leading-7 text-[#e3d9cc] sm:text-sm">
                The right choice is not simply about what something does. It is
                also about how it fits into your life, how it makes you feel,
                and the small difference it can make to an ordinary day.
              </p>

              <p className="mt-5 max-w-[430px] text-[13px] leading-7 text-[#e3d9cc] sm:text-sm">
                We want AURELIS to be a place where that kind of discovery feels
                natural — where exploring is part of the experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="bg-[#f8f4ed] px-6 py-28 sm:px-10 sm:py-36 lg:px-24 lg:py-44">
        <div className="mx-auto max-w-[1400px]">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
            <div>
              <p className="font-mono text-[9px] tracking-[0.22em] text-[#80645c] sm:text-[10px]">
                03 / OUR PERSPECTIVE
              </p>

              <h2 className="mt-7 max-w-[460px] font-serif text-5xl leading-[0.98] tracking-[-0.05em] sm:text-6xl lg:text-7xl">
                The things that guide us.
              </h2>

              <p className="mt-7 max-w-[340px] text-[13px] leading-7 text-[#594943] sm:text-sm">
                A few simple ideas shape the way we think about everything
                AURELIS brings together.
              </p>
            </div>

            <div className="border-t border-[#470d20]/20">
              {principles.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.number}
                    className="group grid gap-5 border-b border-[#470d20]/20 py-8 sm:grid-cols-[65px_1fr_40px] sm:items-start sm:gap-8 sm:py-10"
                  >
                    <span className="pt-2 font-mono text-[10px] tracking-[0.15em] text-[#80645c]">
                      / {item.number}
                    </span>

                    <div>
                      <h3 className="font-serif text-3xl leading-tight tracking-[-0.025em] text-[#470d20] sm:text-4xl">
                        {item.title}
                      </h3>

                      <p className="mt-4 max-w-[480px] text-[13px] leading-7 text-[#594943] sm:text-sm">
                        {item.description}
                      </p>
                    </div>

                    <Icon
                      size={21}
                      strokeWidth={1.3}
                      className="hidden text-[#80645c] transition-transform duration-300 group-hover:-translate-y-1 group-hover:text-[#64152f] sm:block"
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* OUR WORLD */}
      <section className="bg-[#f1e8d8] px-6 py-28 sm:px-10 sm:py-36 lg:px-24 lg:py-44">
        <div className="mx-auto max-w-[1400px]">
          <div className="mb-14 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="font-mono text-[9px] tracking-[0.22em] text-[#80645c] sm:text-[10px]">
                04 / EXPLORE THE POSSIBILITIES
              </p>

              <h2 className="mt-7 max-w-[850px] font-serif text-[clamp(2.8rem,6vw,5.7rem)] leading-[0.95] tracking-[-0.055em]">
                One world.
                <span className="italic text-[#80645c]">
                  {" "}
                  Many discoveries.
                </span>
              </h2>
            </div>

            <Link
              href="/collections"
              className="group inline-flex w-fit items-center gap-4 border-b border-[#470d20]/40 pb-3 font-mono text-[9px] tracking-[0.15em] text-[#470d20] transition-colors hover:border-[#64152f] hover:text-[#64152f]"
            >
              EXPLORE ALL COLLECTIONS
              <ArrowUpRight
                size={15}
                strokeWidth={1.4}
                className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>

          <div className="grid gap-8 md:grid-cols-3 md:gap-5">
            {worlds.map((world) => (
              <Link
                key={world.number}
                href={world.href}
                className="group block min-w-0"
              >
                <div className="relative isolate aspect-[4/5] w-full overflow-hidden bg-[#e8dece]">
                  <Image
                    src={world.image}
                    alt={world.name}
                    fill
                    sizes="(max-width: 767px) 100vw, 33vw"
                    className="object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-[1.055]"
                  />

                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0a0a0b]/65 via-[#0a0a0b]/5 to-transparent transition-opacity duration-500 group-hover:opacity-90" />

                  <span className="absolute top-5 left-5 z-20 font-mono text-[9px] tracking-[0.18em] text-white/90">
                    / {world.number}
                  </span>

                  <div className="absolute right-5 bottom-6 left-5 z-20 text-white sm:right-7 sm:bottom-8 sm:left-7">
                    <p className="mb-2 font-mono text-[8px] tracking-[0.18em] text-white/75">
                      {world.subtitle.toUpperCase()}
                    </p>

                    <div className="flex items-end justify-between gap-4">
                      <h3 className="font-serif text-3xl leading-none tracking-[-0.025em] sm:text-4xl">
                        {world.name}
                      </h3>

                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/60 transition-all duration-300 group-hover:rotate-45 group-hover:border-white group-hover:bg-white group-hover:text-[#470d20]">
                        <ArrowUpRight size={17} strokeWidth={1.4} />
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <p className="text-[12px] text-[#594943] sm:text-[13px]">
                    {world.description}
                  </p>
                  <span className="h-px w-7 shrink-0 bg-[#b9a58a]" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING STATEMENT */}
      <section className="relative overflow-hidden bg-[#350817] px-6 py-32 text-center text-[#f8f4ed] sm:px-10 sm:py-40 lg:py-48">
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[540px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d2bea5]/10" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[390px] w-[390px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d2bea5]/10" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto max-w-[1000px]">
          <p className="font-mono text-[9px] tracking-[0.24em] text-[#d2bea5] sm:text-[10px]">
            THE AURELIS PROMISE
          </p>

          <h2 className="mt-10 font-serif text-[clamp(3.5rem,9vw,8.5rem)] leading-[0.85] tracking-[-0.06em]">
            Beyond
            <br />
            ordinary.
            <span className="mt-5 block font-normal italic text-[#d2bea5]">
              Within reach.
            </span>
          </h2>

          <p className="mx-auto mt-10 max-w-[440px] text-[13px] leading-7 text-[#e3d9cc] sm:mt-12 sm:text-sm">
            We&apos;re here to make every discovery feel a little more
            meaningful. And this is only the beginning.
          </p>

          <Link
            href="/shop"
            className="group mt-12 inline-flex min-h-[54px] items-center justify-center gap-7 rounded-full border border-[#f8f4ed] bg-[#f8f4ed] px-9 py-4 font-mono text-[9px] font-semibold tracking-[0.17em] text-[#470d20] shadow-[0_8px_30px_rgba(0,0,0,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#e8dece] hover:bg-[#e8dece] hover:text-[#470d20] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5]"
            style={{
              backgroundColor: "#d2bea5",
              color: "#470d20",
              borderColor: "#f8f4ed",
            }}
          >
            <span style={{ color: "#470d20" }}>DISCOVER AURELIS</span>

            <ArrowRight
              size={16}
              strokeWidth={1.5}
              className="text-[#470d20] transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </section>
    </main>
  );
}

