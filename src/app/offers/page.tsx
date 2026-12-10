import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { getStorefrontCatalogue } from "@/lib/catalogue";
import { formatPrice } from "@/lib/products";

export const metadata: Metadata = {
  title: "The AURELIS Offers Edit",
  description: "Discover the AURELIS Offers Edit — a little more, for less.",
};

async function OffersContent() {
  await connection();

  const catalogue = await getStorefrontCatalogue();
  const products = catalogue.products;

  const offers = [
    {
      discount: "10%",
      title: "Everyday discoveries.",
      description:
        "A little something extra for the things that make every day better.",
    },
    {
      discount: "20%",
      title: "Considered favourites.",
      description:
        "Discover pieces that bring something special to your everyday.",
    },
    {
      discount: "30%",
      title: "Worth the discovery.",
      description: "A little more to explore across the world of AURELIS.",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      {/* OFFERS HERO */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pt-32 pb-16 text-[#f1e8d8] sm:px-8 sm:pt-36 sm:pb-20 lg:px-16 lg:pb-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_20%,rgba(210,190,165,0.13),transparent_42%),linear-gradient(110deg,#350817_0%,#470d20_65%,#350817_100%)]"
        />

        <div className="mx-auto max-w-[1440px]">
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
                DEMONSTRATION OFFERS
              </p>

              <p className="mt-4 max-w-[390px] text-sm leading-7 text-[#e3d9cc]">
                Explore the AURELIS offers edit. Thoughtful finds, considered
                selections, and a little something extra.
              </p>

              <a
                href="#offers"
                className="group mt-7 inline-flex items-center gap-3 border-b border-[#d2bea5]/50 pb-2 font-mono text-[9px] tracking-[0.14em] text-[#f1e8d8] transition-colors hover:border-[#f1e8d8]"
              >
                EXPLORE THE OFFERS
                <ArrowRight
                  size={14}
                  className="transition-transform group-hover:translate-x-1"
                />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* OFFER TIERS */}
      <section
        id="offers"
        className="scroll-mt-8 px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="max-w-[650px]">
            <p className="font-mono text-[9px] tracking-[0.2em] text-[#8b6d66]">
              A LITTLE SOMETHING EXTRA
            </p>

            <h2 className="mt-4 font-serif text-4xl tracking-[-0.04em] sm:text-5xl">
              Discover the <span className="italic">offers.</span>
            </h2>

            <p className="mt-5 text-sm leading-7 text-[#76645d]">
              Three ways to explore the AURELIS edit. Select an offer to browse
              the collection.
            </p>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {offers.map((offer, index) => (
              <a
                key={offer.discount}
                href="#selected-finds"
                className="group flex min-h-[290px] flex-col justify-between rounded-xl border border-[#470d20]/15 bg-[#f1e8d8] p-7 transition-colors duration-300 hover:bg-[#e8dece] sm:p-9"
              >
                <div className="flex items-start justify-between">
                  <span className="font-mono text-[9px] tracking-[0.15em] text-[#8b6d66]">
                    OFFER 0{index + 1}
                  </span>

                  <ArrowUpRight
                    size={19}
                    className="text-[#8b6d66] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1"
                  />
                </div>

                <div>
                  <p className="font-serif text-6xl tracking-[-0.05em] text-[#470d20] sm:text-7xl">
                    {offer.discount}
                    <span className="text-3xl"> OFF</span>
                  </p>

                  <h3 className="mt-5 font-serif text-2xl">{offer.title}</h3>

                  <p className="mt-3 max-w-[290px] text-sm leading-6 text-[#76645d]">
                    {offer.description}
                  </p>

                  <p className="mt-7 font-mono text-[8px] tracking-[0.14em] text-[#79534f]">
                    EXPLORE THE COLLECTION
                  </p>
                </div>
              </a>
            ))}
          </div>

          <p className="mt-6 text-center font-mono text-[8px] tracking-[0.12em] text-[#8b6d66]">
            DEMONSTRATION OFFERS ONLY — DISCOUNTS ARE NOT CURRENTLY APPLIED TO
            PRODUCT PRICES.
          </p>
        </div>
      </section>

      {/* SELECTED PRODUCTS */}
      <section
        id="selected-finds"
        className="scroll-mt-8 border-t border-[#470d20]/10 bg-[#f1e8d8] px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28"
      >
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col justify-between gap-6 border-b border-[#470d20]/15 pb-7 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[9px] tracking-[0.2em] text-[#8b6d66]">
                THE AURELIS SELECTION
              </p>

              <h2 className="mt-3 font-serif text-4xl tracking-[-0.04em] sm:text-5xl">
                Worth a closer <span className="italic">look.</span>
              </h2>

              <p className="mt-3 text-sm text-[#76645d]">
                Explore products from across our collection.
              </p>
            </div>

            <Link
              href="/shop"
              className="group inline-flex items-center gap-3 font-mono text-[9px] tracking-[0.13em] text-[#470d20]"
            >
              VIEW ALL PRODUCTS
              <ArrowUpRight
                size={15}
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>

          {catalogue.error ? (
            <div className="py-20 text-center">
              <h3 className="font-serif text-3xl">We’ll be back shortly.</h3>
              <p className="mt-3 text-sm text-[#76645d]">
                Our collection is taking a moment to load.
              </p>
            </div>
          ) : products.length > 0 ? (
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
              {products.map((product, index) => (
                <article key={product.id} className="group">
                  <Link href={`/products/${product.slug}`} className="block">
                    <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-[#e8dece]">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading={index < 4 ? "eager" : "lazy"}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]"
                        />
                      ) : (
                        <span className="px-5 text-center font-serif text-xl italic text-[#8b6d66]">
                          AURELIS
                        </span>
                      )}

                      {product.badge && (
                        <span className="absolute top-3 left-3 bg-[#f1e8d8] px-2.5 py-2 font-mono text-[7px] tracking-[0.12em] text-[#470d20] sm:top-4 sm:left-4 sm:text-[8px]">
                          {product.badge}
                        </span>
                      )}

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

                    <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-[#470d20]">
                        {formatPrice(product.price)}
                      </span>

                      {product.oldPrice !== null && (
                        <span className="text-xs text-[#9a8980] line-through">
                          {formatPrice(product.oldPrice)}
                        </span>
                      )}
                    </div>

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
              ))}
            </div>
          ) : (
            <div className="py-20 text-center">
              <h3 className="font-serif text-3xl">
                Something worth discovering.
              </h3>
              <p className="mt-3 text-sm text-[#76645d]">
                Our collection is being prepared. Check back soon.
              </p>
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
