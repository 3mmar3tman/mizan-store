
"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import ProductsHeader from "./ProductsHeader";
import ProductsFilters, {
  type ProductFiltersState,
} from "./ProductsFilters";
import ProductsGrid from "./ProductsGrid";
import {
  getProducts,
  type Product,
  type ProductsResponse,
} from "@/services/product.service";

type ProductsClientProps = {
  initialData: ProductsResponse;
};

export default function ProductsClient({
  initialData,
}: ProductsClientProps) {
  const locale = useLocale();
  const isArabic = locale === "ar";

  const [filters, setFilters] = useState<ProductFiltersState>({
    search: "",
    category: "",
    minPrice: "",
    maxPrice: "",
    sort: "newest",
  });

  const [products, setProducts] = useState<Product[]>(
    initialData.products
  );
  const [totalProducts, setTotalProducts] = useState(
    initialData.pagination.totalProducts
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts({
          search: filters.search || undefined,
          category: filters.category || undefined,
          minPrice: filters.minPrice
            ? Number(filters.minPrice)
            : undefined,
          maxPrice: filters.maxPrice
            ? Number(filters.maxPrice)
            : undefined,
          sort: filters.sort,
        });

        if (!controller.signal.aborted) {
          setProducts(data.products);
          setTotalProducts(data.pagination.totalProducts);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            isArabic
              ? "حدث خطأ أثناء تحميل المنتجات."
              : "Failed to load products."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    const timeout = setTimeout(fetchProducts, 300);

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [filters, isArabic]);

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-7xl space-y-8">
        <ProductsHeader totalProducts={totalProducts} />

        <ProductsFilters
          filters={filters}
          onChange={setFilters}
        />

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
            {error}
          </div>
        ) : loading ? (
          <div className="py-20 text-center text-foreground/60">
            {isArabic ? "جاري تحميل المنتجات..." : "Loading products..."}
          </div>
        ) : (
          <ProductsGrid products={products} />
        )}
      </div>
    </main>
  );
}
