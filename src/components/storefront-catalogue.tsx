import Link from "next/link";
import StorefrontHeader from "@/components/storefront-header";
import { formatPrice, type Product } from "@/lib/products";
import type { StorefrontCategory } from "@/lib/catalogue";
import { ArrowRight, ArrowUpRight } from "lucide-react";

type Props = {
  mode: "collections" | "category";
  categories: StorefrontCategory[];
  products: Product[];
  activeCategory?: StorefrontCategory;
  error?: string | null;
};

function ProductGrid({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="border border-[#470d20]/15 bg-white/50 px-6 py-20 text-center">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#6b514b]">
          NOTHING HERE JUST YET
        </p>
        <h3 className="mt-4 font-serif text-3xl text-[#470d20]">
          Something is on its way.
        </h3>
        <p className="mt-3 text-sm text-[#594943]">
          Check back soon for new additions to this collection.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:gap-y-12 xl:grid-cols-3">
      {products.map((product, index) => {
        const discountPercent = product.discountPercent ?? 0;

        return (
          <article key={product.id} className="group min-w-0 rounded-2xl">
            <Link
              href={`/products/${product.slug}`}
              className="block rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed]"
            >
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#e8dece]">
                {product.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={product.image}
                    alt={product.name}
                    loading={index < 3 ? "eager" : "lazy"}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <span className="font-serif text-3xl italic text-[#806b57]">
                      AURELIS
                    </span>
                  </div>
                )}

                {(discountPercent > 0 || product.badge) && (
                  <span className="absolute top-3 left-3 rounded-full bg-[#f1e8d8] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#470d20]">
                    {discountPercent > 0
                      ? `${discountPercent}% OFF`
                      : product.badge}
                  </span>
                )}

                {product.availability === "Sold out" && (
                  <span className="absolute bottom-3 left-3 rounded-full bg-[#350817] px-3 py-2 font-mono text-[8px] tracking-[0.12em] text-[#f1e8d8]">
                    SOLD OUT
                  </span>
                )}

                <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#f1e8d8] text-[#470d20] opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <ArrowUpRight size={16} />
                </span>
              </div>

              <div className="mt-4">
                {product.brand && (
                  <p className="mb-1 font-mono text-[8px] tracking-[0.13em] text-[#806b57] uppercase">
                    {product.brand}
                  </p>
                )}

                <p className="font-mono text-[8px] tracking-[0.15em] text-[#6b514b] uppercase">
                  {product.category}
                </p>

                <h3 className="mt-2 font-serif text-lg leading-tight text-[#470d20] transition-colors duration-300 group-hover:text-[#64152f] sm:text-xl">
                  {product.name}
                </h3>

                {product.shortDescription && (
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#6b514b]">
                    {product.shortDescription}
                  </p>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#350817]">
                    {formatPrice(product.price)}
                  </span>

                  {product.oldPrice !== null &&
                    product.oldPrice !== undefined && (
                      <span className="text-xs text-[#8b8178] line-through">
                        {formatPrice(product.oldPrice)}
                      </span>
                    )}

                  {discountPercent > 0 && (
                    <span className="font-mono text-[8px] tracking-[0.08em] text-[#79534f]">
                      SAVE {discountPercent}%
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </article>
        );
      })}
    </div>
  );
}

export default function StorefrontCatalogue({
  mode,
  categories,
  products,
  activeCategory,
  error,
}: Props) {
  const isCollections = mode === "collections";

  return (
    <main className="min-h-screen bg-[#f8f4ed] text-[#470d20]">
      <StorefrontHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-[#350817] px-5 pt-32 pb-16 text-[#f1e8d8] sm:px-8 sm:pt-36 sm:pb-20 lg:px-16 lg:pb-24">
        <div className="absolute -top-32 right-[-5%] h-[420px] w-[420px] rounded-full border border-[#d2bea5]/10" />
        <div className="absolute -top-20 right-[2%] h-[300px] w-[300px] rounded-full border border-[#d2bea5]/10" />

        <div className="relative mx-auto max-w-[1440px]">
          <div className="mb-10 flex items-center gap-3 font-mono text-[9px] tracking-[0.2em] text-[#e1cdb2] uppercase">
            <Link
              href="/"
              className="transition-colors hover:text-white focus-visible:text-white"
            >
              Home
            </Link>
            <span>/</span>

            {isCollections ? (
              <span className="text-[#f1e8d8]">Collections</span>
            ) : (
              <>
                <Link
                  href="/collections"
                  className="transition-colors hover:text-white focus-visible:text-white"
                >
                  Collections
                </Link>
                <span>/</span>
                <span className="text-[#f1e8d8]">{activeCategory?.name}</span>
              </>
            )}
          </div>

          <p className="font-mono text-[10px] tracking-[0.22em] text-[#e1cdb2]">
            {isCollections ? "THE WORLD OF AURELIS" : "EXPLORE THE CATEGORY"}
          </p>

          <div className="mt-5 flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <h1 className="max-w-[900px] font-serif text-5xl leading-[0.98] tracking-[-0.045em] sm:text-7xl lg:text-[92px]">
              {isCollections ? (
                <>
                  The considered
                  <span className="block italic text-[#e1cdb2]">
                    collection.
                  </span>
                </>
              ) : (
                <>
                  {activeCategory?.name}
                  <span className="block italic text-[#e1cdb2]">
                    at AURELIS.
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-[360px] text-sm leading-7 text-[#f1e8d8]">
              {isCollections
                ? "A world of thoughtful finds, carefully grouped into collections that bring something special to everyday life."
                : activeCategory?.description ||
                  "Discover a considered selection, chosen with intention and made for everyday living."}
            </p>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/15 pt-6 font-mono text-[9px] tracking-[0.15em] text-[#e1cdb2]">
            <span>{String(categories.length).padStart(2, "0")} CATEGORIES</span>
            <span>{String(products.length).padStart(2, "0")} PRODUCTS</span>
            <span>CURATED BY AURELIS</span>
          </div>
        </div>
      </section>

      {/* COLLECTION DIRECTORY */}
      {isCollections && (
        <section className="px-5 py-16 sm:px-8 lg:px-16 lg:py-20">
          <div className="mx-auto max-w-[1440px]">
            <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[9px] tracking-[0.2em] text-[#6b514b]">
                  FIND YOUR SOMETHING
                </p>
                <h2 className="mt-3 font-serif text-4xl tracking-[-0.035em] sm:text-5xl">
                  Explore our world.
                </h2>
              </div>

              <p className="max-w-[330px] text-sm leading-6 text-[#594943]">
                Five different perspectives. One carefully considered
                collection.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category, index) => {
                const count = products.filter(
                  (product) => product.category === category.name,
                ).length;

                return (
                  <Link
                    key={category.id}
                    href={`/categories/${category.slug}`}
                    className="group flex min-h-[210px] flex-col justify-between rounded-2xl border border-[#470d20]/15 bg-[#f1e8d8] p-6 text-[#470d20] transition-all duration-300 hover:border-[#470d20] hover:bg-[#470d20] hover:text-[#f1e8d8] focus-visible:border-[#470d20] focus-visible:bg-[#470d20] focus-visible:text-[#f1e8d8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed] sm:p-8"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[9px] tracking-[0.15em] text-[#6b514b] transition-colors duration-300 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]">
                        / {String(index + 1).padStart(2, "0")}
                      </span>

                      <ArrowUpRight
                        size={18}
                        className="text-[#6b514b] transition-all duration-300 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]"
                      />
                    </div>

                    <div>
                      <h3 className="max-w-[330px] font-serif text-3xl leading-tight text-[#470d20] transition-colors duration-300 group-hover:!text-[#f1e8d8] group-focus-visible:!text-[#f1e8d8]">
                        {category.name}
                      </h3>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="text-xs leading-5 text-[#594943] transition-colors duration-300 group-hover:text-[#f1e8d8] group-focus-visible:text-[#f1e8d8]">
                          {category.description || "Discover the collection."}
                        </p>

                        <span className="shrink-0 font-mono text-[8px] tracking-[0.1em] text-[#6b514b] transition-colors duration-300 group-hover:text-[#e1cdb2] group-focus-visible:text-[#e1cdb2]">
                          {count} ITEMS
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* PRODUCTS */}
      <section className="px-5 pb-20 sm:px-8 lg:px-16 lg:pb-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-5 border-b border-[#470d20]/15 pb-6">
            <div>
              <h2 className="mt-3 pt-3 font-serif text-4xl tracking-[-0.035em]">
                {isCollections
                  ? "Discover the pieces."
                  : "Inside this collection."}
              </h2>
            </div>

            <span className="font-mono text-[9px] tracking-[0.12em] text-[#594943]">
              {products.length} {products.length === 1 ? "PRODUCT" : "PRODUCTS"}
            </span>
          </div>

          {error ? (
            <div className="border border-[#470d20]/15 bg-white/50 p-8 text-center">
              <p className="font-serif text-2xl text-[#470d20]">
                We couldn&apos;t load the catalogue.
              </p>
              <p className="mt-2 text-sm text-[#594943]">
                Please try again in a little while.
              </p>
            </div>
          ) : (
            <ProductGrid products={products} />
          )}

          {isCollections && (
            <div className="mt-14 text-center">
              <Link
                href="/shop"
                className="group inline-flex items-center gap-5 rounded-full bg-[#470d20] px-8 py-4 font-mono text-[9px] tracking-[0.15em] !text-[#f1e8d8] transition-colors duration-300 hover:bg-[#64152f] hover:!text-white focus-visible:bg-[#64152f] focus-visible:!text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#64152f] focus-visible:ring-offset-4 focus-visible:ring-offset-[#f8f4ed]"
              >
                EXPLORE THE ENTIRE SHOP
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
      <section className="bg-[#470d20] px-5 py-16 text-center text-[#f1e8d8] sm:px-8">
        <p className="font-mono text-[9px] tracking-[0.2em] text-[#e1cdb2]">
          BEYOND ORDINARY, WITHIN REACH.
        </p>
        <p className="mx-auto mt-4 max-w-[600px] font-serif text-3xl leading-tight sm:text-4xl">
          Good things are worth taking your time to discover.
        </p>
      </section>
    </main>
  );
}
