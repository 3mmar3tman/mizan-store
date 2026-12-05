
import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import ProductsClient from "@/components/products/ProductsClient";
import type { ProductsResponse } from "@/services/product.service";
import { getProducts } from "@/services/product.service";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ProductsPage({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-background px-5 py-20">
          <div className="mx-auto max-w-7xl text-center text-foreground/60">
            {locale === "ar" ? "جاري تحميل المنتجات..." : "Loading products..."}
          </div>
        </main>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}

async function ProductsContent() {
  let initialData: ProductsResponse;

  try {
    initialData = await getProducts({
      page: 1,
      limit: 12,
      sort: "newest",
    });
  } catch {
    initialData = {
      success: false,
      results: 0,
      pagination: {
        currentPage: 1,
        limit: 12,
        totalProducts: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      },
      products: [],
    };
  }

  return <ProductsClient initialData={initialData} />;
}
