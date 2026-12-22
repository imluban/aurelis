import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import ProductDetail from "@/components/product-detail";
import { getStorefrontCatalogue } from "@/lib/catalogue";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

async function getProductBySlug(slug: string) {
  const catalogue = await getStorefrontCatalogue();

  if (catalogue.error) {
    return {
      product: null,
      catalogue,
    };
  }

  const product = catalogue.products.find((item) => item.slug === slug) ?? null;

  return {
    product,
    catalogue,
  };
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const { product } = await getProductBySlug(slug);

    if (!product) {
      return {
        title: "Product Not Found",
        description:
          "This product may no longer be available in the AURELIS collection.",
        robots: {
          index: false,
          follow: true,
        },
      };
    }

    const title = product.seoTitle?.trim() || `${product.name} | AURELIS`;

    const description =
      product.seoDescription?.trim() ||
      product.shortDescription?.trim() ||
      product.description?.trim() ||
      `Discover ${product.name} from AURELIS. Beyond Ordinary, Within Reach.`;

    const image = product.image || undefined;

    return {
      title,
      description,
      alternates: {
        canonical: `/products/${product.slug}`,
      },
      openGraph: {
        type: "website",
        title,
        description,
        siteName: "AURELIS",
        url: `/products/${product.slug}`,
        images: image
          ? [
              {
                url: image,
                alt: product.name,
              },
            ]
          : undefined,
      },
      twitter: {
        card: image ? "summary_large_image" : "summary",
        title,
        description,
        images: image ? [image] : undefined,
      },
    };
  } catch (error) {
    console.error("Product metadata error:", error);

    return {
      title: "Discover a Product | AURELIS",
      description: "Explore considered finds from the AURELIS collection.",
    };
  }
}

function ProductLoading() {
  return (
    <main className="min-h-screen bg-[#f8f4ed] px-5 py-12 sm:px-8 lg:px-16">
      <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-2">
        <div className="aspect-[4/5] animate-pulse bg-[#e8dece]" />

        <div className="space-y-6 py-8">
          <div className="h-3 w-32 animate-pulse bg-[#e8dece]" />
          <div className="h-20 w-3/4 animate-pulse bg-[#e8dece]" />
          <div className="h-6 w-28 animate-pulse bg-[#e8dece]" />
          <div className="mt-12 h-24 w-full animate-pulse bg-[#e8dece]" />
          <div className="h-14 w-full animate-pulse bg-[#e8dece]" />
        </div>
      </div>
    </main>
  );
}

async function ProductContent({ params }: ProductPageProps) {
  await connection();

  const { slug } = await params;
  const { product, catalogue } = await getProductBySlug(slug);

  if (catalogue.error) {
    throw new Error(catalogue.error);
  }

  if (!product) {
    notFound();
  }

  const relatedProducts = catalogue.products
    .filter(
      (item) => item.id !== product.id && item.availability === "IN STOCK",
    )
    .sort((a, b) => {
      const aSameCategory = a.category === product.category ? 1 : 0;
      const bSameCategory = b.category === product.category ? 1 : 0;

      return bSameCategory - aSameCategory;
    })
    .slice(0, 12);

  const variants = catalogue.variants
    .filter((variant) => variant.productId === product.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <ProductDetail
      product={product}
      relatedProducts={relatedProducts}
      variants={variants}
    />
  );
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductLoading />}>
      <ProductContent params={params} />
    </Suspense>
  );
}
