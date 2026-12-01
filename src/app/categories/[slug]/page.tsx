import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import StorefrontCatalogue from "@/components/storefront-catalogue";
import { getStorefrontCatalogue } from "@/lib/catalogue";

type CategoryPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  await connection();

  const { slug } = await params;
  const catalogue = await getStorefrontCatalogue();

  const category = catalogue.categories.find((item) => item.slug === slug);

  if (!category) {
    return {
      title: "Collection not found",
    };
  }

  return {
    title: category.name,
    description:
      category.description ||
      `Explore the ${category.name} collection at AURELIS.`,
  };
}

async function CategoryContent({ params }: CategoryPageProps) {
  await connection();

  const { slug } = await params;
  const catalogue = await getStorefrontCatalogue();

  if (catalogue.error) {
    return (
      <StorefrontCatalogue
        mode="category"
        categories={catalogue.categories}
        products={[]}
        error={catalogue.error}
      />
    );
  }

  const category = catalogue.categories.find((item) => item.slug === slug);

  if (!category) {
    notFound();
  }

  const categoryProducts = catalogue.products.filter(
    (product) => product.category === category.name,
  );

  return (
    <StorefrontCatalogue
      mode="category"
      categories={catalogue.categories}
      products={categoryProducts}
      activeCategory={category}
    />
  );
}

function CategoryLoading() {
  return (
    <main className="min-h-screen bg-[#f8f4ed]">
      <section className="bg-[#350817] px-6 py-24 text-[#f1e8d8]">
        <div className="mx-auto max-w-[1440px]">
          <p className="font-mono text-xs tracking-[0.2em] text-[#d2bea5]">
            EXPLORE THE CATEGORY
          </p>
          <div className="mt-6 h-16 w-2/3 animate-pulse bg-white/10" />
          <div className="mt-4 h-8 w-1/3 animate-pulse bg-white/10" />
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-6 py-16">
        <div className="h-8 w-48 animate-pulse bg-[#e8dece]" />
        <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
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

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <Suspense fallback={<CategoryLoading />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
