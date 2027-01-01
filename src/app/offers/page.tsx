import { Suspense } from "react";
import Image from "next/image";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { getStorefrontCatalogue } from "@/lib/catalogue";
import { formatPrice } from "@/lib/products";

export const metadata: Metadata = {
  title: "The AURELIS Offers Edit",
  description:
    "Explore genuine AURELIS offers and discover products with current discounts.",
};

async function OffersContent() {
  await connection();

  const catalogue = await getStorefrontCatalogue();

  const offers = catalogue.products
    .filter(
      (product) =>
        (product.discountPercent ?? 0) > 0 &&
        product.oldPrice != null &&
        product.oldPrice > product.price,
    )
    .sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0));

  const highestDiscount = Math.max(
    0,
    ...offers.map((product) => product.discountPercent ?? 0),
  );

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      {/* OFFERS HERO */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pt-32 pb-16 text-[#f1e8d8] sm:px-8 sm:pt-36 sm:pb-20 lg:px-16 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_20%,rgba(210,190,165,0.13),transparent_42%),linear-gradient(110deg,#350817_0%,#470d20_65%,#350817_100%)]"
        />

        <div className="relative mx-auto max-w-[1440px]">
          <div className="mb-10 flex items-center gap-3 font-mono text-[9px] tracking-[0.2em] uppercase text-[#d2bea5]">
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#f1e8d8]">Offers</span>
          </div>

          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="font-mono text-[10px] tracking-[0.22em] text-[#d2bea5]">
                THE AURELIS EDIT
              </p>

              <h1 className="mt-6 max-w-[900px] font-serif text-6xl leading-[0.95] tracking-[-0.05em] sm:text-7xl lg:text-[104px]">
                A little more,
                <span className="block italic text-[#d2bea5]">for less.</span>
              </h1>
            </div>

            <div className="lg:pb-2">
              <p className="font-mono text-[10px] tracking-[0.18em] text-[#d2bea5]">
                CONSIDERED FINDS. REAL SAVINGS.
              </p>

              <p className="mt-4 max-w-[390px] text-sm leading-7 text-[#e3d9cc]">
                Discover selected pieces from across AURELIS, with genuine
                savings already reflected in their prices.
              </p>

              <a
                href="#offers"
                className="group mt-7 inline-flex items-center gap-3 border-b border-[#d2bea5]/50 pb-2 font-mono text-[9px] tracking-[0.14em] text-[#f1e8d8] transition-colors hover:border-[#f1e8d8]"
              >
                EXPLORE CURRENT OFFERS
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CURRENT OFFERS */}
      <section
        id="offers"
        className="scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 border-b border-[#470d20]/15 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#8b6d66]">
                A LITTLE SOMETHING EXTRA
              </p>

              <h2 className="mt-4 font-serif text-4xl tracking-[-0.04em] sm:text-5xl">
                Discover the <span className="italic">offers.</span>
              </h2>

              <p className="mt-5 max-w-[560px] text-sm leading-7 text-[#76645d]">
                Explore products with current price reductions. Every offer
                shown here comes directly from the actual product pricing.
              </p>
            </div>

            <div className="flex items-end gap-8">
              <div>
                <p className="font-mono text-[8px] tracking-[0.15em] text-[#8b6d66]">
                  DISCOUNTED PRODUCTS
                </p>
                <p className="mt-2 font-serif text-4xl">
                  {offers.length.toString().padStart(2, "0")}
                </p>
              </div>

              {highestDiscount > 0 && (
                <div>
                  <p className="font-mono text-[8px] tracking-[0.15em] text-[#8b6d66]">
                    UP TO
                  </p>
                  <p className="mt-2 font-serif text-4xl">{highestDiscount}%</p>
                </div>
              )}
            </div>
          </div>

          {catalogue.error ? (
            <div className="py-24 text-center">
              <h3 className="font-serif text-3xl">We’ll be back shortly.</h3>
              <p className="mt-3 text-sm text-[#76645d]">
                Our collection is taking a moment to load.
              </p>
            </div>
          ) : offers.length > 0 ? (
            <>
              <div className="mt-8 flex items-center justify-between">
                <p className="font-mono text-[8px] tracking-[0.14em] text-[#8b6d66]">
                  {offers.length} CURRENT{" "}
                  {offers.length === 1 ? "OFFER" : "OFFERS"}
                </p>

                <p className="font-mono text-[8px] tracking-[0.14em] text-[#8b6d66]">
                  SORTED BY BIGGEST SAVING
                </p>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
                {offers.map((product, index) => {
                  const discountPercent = product.discountPercent ?? 0;
                  const originalPrice = product.oldPrice ?? product.price;
                  const savings = originalPrice - product.price;

                  return (
                    <article key={product.id} className="group">
                      <Link
                        href={`/products/${product.slug}`}
                        className="block"
                      >
                        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#e8dece]">
                          {product.image ? (
                            <Image
                              src={product.image}
                              alt={product.name}
                              fill
                              unoptimized
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                              loading={index < 4 ? "eager" : "lazy"}
                              className="object-cover transition-transform duration-700 group-hover:scale-[1.045]"
                            />
                          ) : (
                            <span className="px-5 text-center font-serif text-xl italic text-[#8b6d66]">
                              AURELIS
                            </span>
                          )}

                          <span className="absolute top-3 left-3 bg-[#470d20] px-2.5 py-2 font-mono text-[8px] tracking-[0.1em] text-[#f1e8d8] sm:top-4 sm:left-4 sm:text-[9px]">
                            {discountPercent}% OFF
                          </span>

                          <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#f1e8d8] text-[#470d20] transition-all duration-300 group-hover:rotate-45 sm:right-4 sm:bottom-4 sm:h-10 sm:w-10">
                            <ArrowUpRight size={16} />
                          </span>
                        </div>
                      </Link>

                      <div className="pt-4">
                        <p className="font-mono text-[7px] tracking-[0.1em] text-[#8b6d66] sm:text-[8px] sm:tracking-[0.13em]">
                          {product.category.toUpperCase()}
                        </p>

                        <Link href={`/products/${product.slug}`}>
                          <h3 className="mt-1 font-serif text-xl leading-tight text-[#470d20] transition-colors group-hover:text-[#8b6d66] sm:text-2xl">
                            {product.name}
                          </h3>
                        </Link>

                        {product.shortDescription && (
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#76645d]">
                            {product.shortDescription}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-sm font-semibold text-[#470d20]">
                            {formatPrice(product.price)}
                          </span>

                          <span className="text-xs text-[#9a8980] line-through">
                            {formatPrice(originalPrice)}
                          </span>
                        </div>

                        <p className="mt-2 font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
                          YOU SAVE {formatPrice(savings)}
                        </p>

                        <p className="mt-2 flex items-center gap-2 text-[9px] text-[#8b6d66]">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              product.availability === "Available"
                                ? "bg-[#71866b]"
                                : "bg-[#a65c52]"
                            }`}
                          />
                          {product.availability}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-24 text-center">
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#8b6d66]">
                THE AURELIS COLLECTION
              </p>

              <h3 className="mt-5 font-serif text-3xl sm:text-4xl">
                Something worth discovering.
              </h3>

              <p className="mx-auto mt-4 max-w-[400px] text-sm leading-7 text-[#76645d]">
                There are no discounted products at the moment. Keep exploring
                our collection for your next discovery.
              </p>

              <Link
                href="/shop"
                className="group mt-8 inline-flex min-h-[48px] items-center justify-center gap-3 rounded-full bg-[#470d20] px-7 py-3 font-mono text-[9px] tracking-[0.13em] text-[#f1e8d8] transition-colors hover:bg-[#64152f]"
              >
                EXPLORE THE SHOP
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* CLOSING STRIP */}
      <section className="bg-[#470d20] px-5 py-16 text-center text-[#f1e8d8] sm:px-8 sm:py-20">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#d2bea5]">
          BEYOND ORDINARY, WITHIN REACH.
        </p>

        <h2 className="mx-auto mt-5 max-w-[700px] font-serif text-4xl leading-tight sm:text-5xl">
          There’s always something <span className="italic">to discover.</span>
        </h2>

        <Link
          href="/shop"
          className="group mt-8 inline-flex min-h-[50px] items-center justify-center gap-4 rounded-full bg-[#f1e8d8] px-7 py-3.5 font-mono text-[9px] font-medium tracking-[0.13em] !text-[#470d20] uppercase shadow-sm transition-all duration-300 hover:bg-[#d2bea5] hover:shadow-md"
        >
          EXPLORE THE SHOP
          <ArrowRight
            size={15}
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      </section>
    </main>
  );
}

function OffersLoading() {
  return (
    <main className="min-h-screen bg-[#f8f4ed]">
      <section className="bg-[#350817] px-6 py-24 text-[#f1e8d8]">
        <div className="mx-auto max-w-[1440px]">
          <p className="font-mono text-xs tracking-[0.2em] text-[#d2bea5]">
            THE AURELIS EDIT
          </p>

          <h1 className="mt-6 font-serif text-6xl">
            A little more, <span className="italic">for less.</span>
          </h1>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-6 py-16">
        <div className="h-8 w-48 animate-pulse bg-[#e8dece]" />

        <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[4/5] animate-pulse bg-[#e8dece]"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

export default function OffersPage() {
  return (
    <Suspense fallback={<OffersLoading />}>
      <OffersContent />
    </Suspense>
  );
}

