import { Suspense } from "react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Sparkles } from "lucide-react";
import { connection } from "next/server";
import HomeHero from "@/components/home-hero";

import {
  getStorefrontCatalogue,
  type StorefrontCategory,
} from "@/lib/catalogue";
import { formatPrice, type Product } from "@/lib/products";

const buttonPrimary =
  "group inline-flex min-h-[50px] items-center justify-center gap-4 rounded-full bg-[#470d20] px-7 py-3.5 font-mono text-[9px] font-medium tracking-[0.13em] !text-[#f8f4ed] uppercase shadow-sm transition-all duration-300 hover:bg-[#64152f] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#470d20]";

const buttonLight =
  "group inline-flex min-h-[50px] items-center justify-center gap-4 rounded-full bg-[#f1e8d8] px-7 py-3.5 font-mono text-[9px] font-medium tracking-[0.13em] !text-[#470d20] uppercase shadow-sm transition-all duration-300 hover:bg-[#d2bea5] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5]";

const buttonOutlineDark =
  "group inline-flex min-h-[50px] items-center justify-center gap-4 rounded-full border border-[#f1e8d8]/60 bg-transparent px-7 py-3.5 font-mono text-[9px] font-medium tracking-[0.13em] !text-[#f8f4ed] uppercase transition-all duration-300 hover:border-[#f1e8d8] hover:bg-[#f1e8d8] hover:!text-[#470d20] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5]";

function SectionLabel({
  children,
  light = false,
}: {
  children: ReactNode;
  light?: boolean;
}) {
  return (
    <p
      className={`font-mono text-[9px] tracking-[0.2em] uppercase ${
        light ? "text-[#e2cdb4]" : "text-[#79534f]"
      }`}
    >
      {children}
    </p>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: string;
  light?: boolean;
}) {
  return (
    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
      <div>
        <SectionLabel light={light}>{eyebrow}</SectionLabel>
        <h2
          className={`mt-4 font-serif text-4xl leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-6xl ${
            light ? "text-[#f8f4ed]" : "text-[#470d20]"
          }`}
        >
          {title}
        </h2>
      </div>

      {description && (
        <p
          className={`max-w-[340px] text-sm leading-7 ${
            light ? "text-[#f1e8d8]" : "text-[#62534d]"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

function ProductCard({
  product,
  index,
  featured = false,
}: {
  product: Product;
  index: number;
  featured?: boolean;
}) {
  return (
    <article
      className={`group min-w-0 ${
        featured ? "lg:col-span-2 lg:row-span-2" : ""
      }`}
    >
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#e8dece]">
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image}
              alt={product.name}
              loading={index < 2 ? "eager" : "lazy"}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-serif text-3xl italic text-[#8b705e]">
                AURELIS
              </span>
            </div>
          )}

          {product.badge && (
            <span className="absolute top-3 left-3 rounded-full bg-[#f8f4ed] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#470d20]">
              {product.badge}
            </span>
          )}

          {product.availability === "Sold out" && (
            <span className="absolute right-3 bottom-3 rounded-full bg-[#350817] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#f8f4ed]">
              SOLD OUT
            </span>
          )}

          <span className="absolute right-3 bottom-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f8f4ed] text-[#470d20] opacity-0 transition-all duration-300 group-hover:opacity-100">
            <ArrowUpRight size={17} />
          </span>
        </div>

        <div className="mt-4">
          <p className="font-mono text-[8px] tracking-[0.15em] text-[#79534f] uppercase">
            {product.category}
          </p>

          <h3 className="mt-2 font-serif text-lg leading-tight text-[#470d20] transition-colors group-hover:text-[#713b4a] sm:text-xl">
            {product.name}
          </h3>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-[#470d20]">
              {formatPrice(product.price)}
            </span>

            {product.oldPrice !== null && (
              <span className="text-xs text-[#79534f] line-through">
                {formatPrice(product.oldPrice)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}

function EmptyProducts({
  message = "Something is on its way.",
}: {
  message?: string;
}) {
  return (
    <div className="border border-[#470d20]/15 bg-white/40 px-6 py-16 text-center">
      <p className="font-mono text-[9px] tracking-[0.2em] text-[#79534f]">
        THE AURELIS EDIT
      </p>
      <h3 className="mt-4 font-serif text-3xl text-[#470d20]">{message}</h3>
      <p className="mt-3 text-sm text-[#62534d]">
        Check back soon for new additions.
      </p>
    </div>
  );
}

const categoryCovers: Record<string, string> = {
  "fashion-accessories": "/images/categories/fashion-accessories.jpg",
  "electronics-gadgets": "/images/categories/electronics-gadgets.jpg",
  "home-living": "/images/categories/home-living.jpg",
  "beauty-personal-care": "/images/categories/beauty-personal-care.jpg",
  "lifestyle-everyday-essentials":
    "/images/categories/lifestyle-everyday-essentials.jpg",
};

function CategoryCard({
  category,
  products,
  index,
}: {
  category: StorefrontCategory;
  products: Product[];
  index: number;
}) {
  const categoryProducts = products.filter(
    (product) => product.category === category.name,
  );

  const coverImage = categoryCovers[category.slug];

  const imagePosition =
    category.slug === "fashion-accessories" ? "center 50%" : "center";

  return (
    <Link
      href={`/categories/${category.slug}`}
      className={`group relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#d2bea5]/20 bg-[#350817] p-6 transition-all duration-500 hover:-translate-y-1 hover:border-[#d2bea5]/60 hover:shadow-[0_22px_55px_rgba(20,0,8,0.3)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d2bea5] sm:min-h-[340px] sm:p-8 ${
        index === 0 ? "lg:row-span-2 lg:min-h-full" : ""
      }`}
    >
      {/* Full-card background image */}
      {coverImage ? (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-cover bg-no-repeat transition-transform duration-1000 ease-out group-hover:scale-110"
          style={{
            backgroundImage: `url("${coverImage}")`,
            backgroundPosition: imagePosition,
          }}
        />
      ) : (
        <div className="absolute inset-0 z-0 bg-gradient-to-br from-[#64152f] via-[#350817] to-[#20040d]" />
      )}

      {/* Consistent image treatment */}
      <div className="absolute inset-0 z-10 bg-gradient-to-b from-[#20040d]/35 via-[#250711]/25 to-[#1c050d]/95" />
      <div className="absolute inset-0 z-10 bg-gradient-to-r from-[#250711]/25 to-transparent" />

      {/* Top details */}
      <div className="relative z-20 flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-[0.18em] text-[#f1e8d8]/85">
          COLLECTION / {String(index + 1).padStart(2, "0")}
        </span>

        <span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#f1e8d8]/55 bg-[#250711]/25 text-[#f8f4ed] backdrop-blur-sm transition-all duration-300 group-hover:border-[#f1e8d8] group-hover:bg-[#f1e8d8] group-hover:text-[#470d20]">
          <ArrowUpRight
            size={18}
            className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </span>
      </div>

      {/* Category details */}
      <div className="relative z-20 mt-16">
        <div className="mb-4 flex items-center gap-3">
          <span className="h-px w-8 bg-[#d2bea5]" />
          <p className="font-mono text-[9px] tracking-[0.17em] text-[#f1e8d8]/90 uppercase">
            {categoryProducts.length}{" "}
            {categoryProducts.length === 1 ? "PRODUCT" : "PRODUCTS"}
          </p>
        </div>

        <h3 className="max-w-[360px] font-serif text-3xl leading-[1.04] tracking-[-0.025em] text-[#f8f4ed] transition-transform duration-500 group-hover:translate-x-1 sm:text-4xl">
          {category.name}
        </h3>

        {category.description && (
          <p className="mt-3 max-w-[320px] text-[13px] leading-6 text-[#f1e8d8]/90">
            {category.description}
          </p>
        )}

        <div className="mt-6 flex items-center gap-3 font-mono text-[9px] tracking-[0.14em] text-[#e2cdb4] uppercase opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          Explore category
          <ArrowRight size={13} />
        </div>
      </div>
    </Link>
  );
}

function HomeLoading() {
  return (
    <main className="min-h-screen bg-[#f8f4ed]">
      <div className="h-[650px] animate-pulse bg-[#350817] sm:h-[720px]" />
      <div className="mx-auto max-w-[1440px] space-y-5 px-5 py-20">
        <div className="h-4 w-32 animate-pulse bg-[#e8dece]" />
        <div className="h-12 max-w-xl animate-pulse bg-[#e8dece]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="aspect-square animate-pulse bg-[#e8dece]" />
          <div className="aspect-square animate-pulse bg-[#e8dece]" />
          <div className="aspect-square animate-pulse bg-[#e8dece]" />
          <div className="aspect-square animate-pulse bg-[#e8dece]" />
        </div>
      </div>
    </main>
  );
}

async function HomeContent() {
  await connection();

  const catalogue = await getStorefrontCatalogue();

  const { categories, products, error } = catalogue;

  const featuredProducts = products
    .filter((product) => product.badge === "FEATURED")
    .slice(0, 4);

  const newArrivals = [...products].sort((a, b) => b.date - a.date).slice(0, 4);

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8f4ed] text-[#470d20]">
      {/* HERO */}
      <HomeHero />

      {/* BRAND INTRODUCTION */}
      <section
        id="brand-intro"
        className="relative isolate overflow-hidden border-b border-[#470d20]/10 bg-[#f1e8d8] px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28"
      >
        {/* Soft champagne silk background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: "url('/images/brand/brand-intro-silk.webp')",
          }}
        />

        {/* Cream overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[#f1e8d8]/65"
        />

        <div className="relative z-10 mx-auto grid max-w-[1440px] gap-9 md:grid-cols-[0.8fr_1.5fr] md:items-stretch">
          {/* Editorial label */}
          <div className="md:border-r md:border-[#b9a58a]/60 md:pr-9">
            <SectionLabel>A DIFFERENT KIND OF DISCOVERY</SectionLabel>

            <div className="mt-5 flex items-center gap-3 text-[#8b705e]">
              <Sparkles size={17} strokeWidth={1.3} />

              <span className="font-mono text-[8px] tracking-[0.15em]">
                EST. WITH INTENTION
              </span>
            </div>
          </div>

          {/* Main brand introduction */}
          <div className="md:pl-2">
            <h2 className="max-w-[900px] font-serif text-4xl leading-[1.08] tracking-[-0.04em] text-[#470d20] sm:text-5xl lg:text-6xl">
              Not just things you need.
              <span className="italic"> Things worth discovering.</span>
            </h2>

            <p className="mt-6 max-w-[570px] text-sm leading-7 text-[#62534d]">
              From personal style to the spaces you call home, AURELIS brings
              together a carefully considered world of products, ideas, and
              everyday inspiration.
            </p>
          </div>
        </div>
      </section>

      {/* CATEGORY DISCOVERY */}
      <section className="relative isolate overflow-hidden bg-[#350817] px-5 py-20 text-[#f1e8d8] sm:px-8 sm:py-24 lg:px-16 lg:py-28">
        {/* Folded burgundy fabric background */}
        <div
          className="pointer-events-none absolute inset-0 z-[-2] bg-cover bg-center"
          style={{
            backgroundImage: "url('/images/category-fabric-bg.webp')",
          }}
        />

        {/* Dark wine overlay for consistent contrast */}
        <div className="pointer-events-none absolute inset-0 z-[-1] bg-[#350817]/5" />

        {/* Subtle depth around the edges */}
        <div className="pointer-events-none absolute inset-0 z-[-1] bg-gradient-to-b from-[#250711]/45 via-transparent to-[#250711]/55" />

        <div className="relative z-10 mx-auto max-w-[1440px]">
          <SectionHeading
            eyebrow="EXPLORE OUR WORLD"
            title={
              <>
                Find your{" "}
                <span className="italic text-[#e2cdb4]">something.</span>
              </>
            }
            description="Different interests, different discoveries. Explore the categories that make up the world of AURELIS."
            light
          />

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[minmax(300px,1fr)_minmax(300px,1fr)]">
            {categories.map((category, index) => (
              <CategoryCard
                key={category.id}
                category={category}
                products={products}
                index={index}
              />
            ))}
          </div>

          {!error && categories.length === 0 && (
            <div className="mt-10 border border-white/20 px-6 py-12 text-center">
              <p className="font-serif text-2xl text-[#f8f4ed]">
                Our collections are taking shape.
              </p>
              <p className="mt-3 text-sm text-[#f1e8d8]">
                New discoveries will be appearing here soon.
              </p>
            </div>
          )}

          {error && (
            <p className="mt-8 text-sm text-[#f1e8d8]">
              Categories are temporarily unavailable.
            </p>
          )}

          <div className="mt-10 flex justify-center">
            <Link href="/collections" className={buttonOutlineDark}>
              Explore all collections
              <ArrowUpRight
                size={15}
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="relative isolate overflow-hidden bg-[#f1e8d8] px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28">
        {/* Cream background image */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage:
              "url('/images/brand/featured-products-cream.webp')",
          }}
        />

        {/* Soft cream overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[#f1e8d8]/70"
        />

        <div className="relative z-10 mx-auto max-w-[1440px]">
          <div className="mx-auto max-w-[1440px]">
            <SectionHeading
              eyebrow="THE AURELIS EDIT"
              title={
                <>
                  Worth a closer <span className="italic">look.</span>
                </>
              }
              description="A selection of products chosen by AURELIS. Discover the pieces we've put in the spotlight."
            />

            <div className="mt-12">
              {error ? (
                <EmptyProducts message="Our selection is taking a moment." />
              ) : featuredProducts.length === 4 ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 lg:grid-rows-2 lg:gap-x-7 lg:gap-y-8">
                  {featuredProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={index}
                      featured={index === 0}
                    />
                  ))}

                  <div className="flex min-h-[140px] flex-col items-start justify-center border-t border-[#470d20]/15 px-1 py-6 lg:col-start-4 lg:row-start-2 lg:min-h-0 lg:border-t-0 lg:pl-2">
                    <p className="font-mono text-[8px] tracking-[0.18em] text-[#79534f]">
                      BEYOND THE EDIT
                    </p>

                    <p className="mt-3 max-w-[210px] font-serif text-xl leading-tight text-[#470d20] sm:text-2xl">
                      There&apos;s more to discover.
                    </p>

                    <Link
                      href="/shop"
                      className="group mt-5 inline-flex items-center gap-3 border-b border-[#470d20]/40 pb-2 font-mono text-[9px] tracking-[0.12em] text-[#470d20] transition-colors hover:border-[#64152f] hover:text-[#64152f]"
                    >
                      EXPLORE THE SHOP
                      <ArrowUpRight
                        size={14}
                        className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </Link>
                  </div>
                </div>
              ) : featuredProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
                  {featuredProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      index={index}
                    />
                  ))}
                </div>
              ) : (
                <EmptyProducts message="Something special is on its way." />
              )}
            </div>

            <div className="mt-12 flex justify-center">
              <Link href="/shop" className={buttonPrimary}>
                Discover the entire shop
                <ArrowRight
                  size={15}
                  className="transition-transform group-hover:translate-x-1"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND STATEMENT */}
      <section className="relative overflow-hidden bg-[#350817] px-5 py-24 text-[#f8f4ed] sm:px-8 sm:py-32 lg:px-16">
        <div className="pointer-events-none absolute -right-24 -top-40 h-[420px] w-[420px] rounded-full border border-[#d2bea5]/10" />
        <div className="pointer-events-none absolute -right-8 -top-24 h-[290px] w-[290px] rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <SectionLabel light>THE THOUGHT BEHIND AURELIS</SectionLabel>

            <p className="mt-6 font-serif text-2xl italic text-[#e2cdb4] sm:text-3xl">
              A little less ordinary.
            </p>
          </div>

          <div>
            <h2 className="font-serif text-5xl leading-[1.02] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              More meaning in
              <span className="block italic text-[#e2cdb4]">
                everyday choices.
              </span>
            </h2>

            <p className="mt-7 max-w-[520px] text-sm leading-7 text-[#f1e8d8]">
              We believe shopping should feel like discovery. The right choice
              is not simply about what something does, but how it fits into your
              life. That&apos;s the thinking behind AURELIS.
            </p>

            <Link href="/collections" className={`${buttonOutlineDark} mt-9`}>
              Find your next discovery
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="bg-[#f1e8d8] px-5 py-20 sm:px-8 sm:py-24 lg:px-16 lg:py-28">
        <div className="mx-auto max-w-[1440px]">
          <SectionHeading
            eyebrow="FRESH FROM AURELIS"
            title={
              <>
                Just found. <span className="italic">Just added.</span>
              </>
            }
            description="The latest additions to our growing collection. There's always something new to discover."
          />

          <div className="mt-12">
            {error ? (
              <EmptyProducts message="New arrivals will return shortly." />
            ) : newArrivals.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
                {newArrivals.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <EmptyProducts message="Our first arrivals are on their way." />
            )}
          </div>

          <div className="mt-12 flex justify-center">
            <Link href="/shop" className={buttonPrimary}>
              Browse all products
              <ArrowUpRight
                size={15}
                className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* CLOSING BRAND MOMENT */}
      <section className="relative overflow-hidden bg-[#470d20] px-5 py-24 text-center text-[#f8f4ed] sm:px-8 sm:py-32">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="select-none font-serif text-[26vw] leading-none tracking-[-0.08em] text-white/[0.035]">
            A
          </span>
        </div>

        <div className="relative mx-auto max-w-[850px]">
          <SectionLabel light>BEYOND ORDINARY, WITHIN REACH.</SectionLabel>

          <h2 className="mt-7 font-serif text-5xl leading-[1.02] tracking-[-0.05em] sm:text-7xl lg:text-8xl">
            Your next
            <span className="block italic text-[#e2cdb4]">
              discovery awaits.
            </span>
          </h2>

          <p className="mx-auto mt-7 max-w-[430px] text-sm leading-7 text-[#f1e8d8]">
            Take a look around. Find something unexpected. Make the everyday a
            little more extraordinary.
          </p>

          <Link href="/shop" className={`${buttonLight} mt-10`}>
            Start discovering
            <ArrowUpRight
              size={16}
              className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1"
            />
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeLoading />}>
      <HomeContent />
    </Suspense>
  );
}
