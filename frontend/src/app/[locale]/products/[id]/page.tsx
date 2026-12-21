import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import {
  getProductById,
  type Product,
} from "@/services/product.service";
import ProductDetailsClient from "./ProductDetailsClient";

type ProductDetailsPageProps = {
  params: Promise<{ locale: string; id: string }>;
};

export default function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  return (
    <Suspense fallback={<ProductDetailsSkeleton />}>
      <ProductDetailsContent params={params} />
    </Suspense>
  );
}

async function ProductDetailsContent({
  params,
}: ProductDetailsPageProps) {
  const { locale, id } = await params;

  setRequestLocale(locale);

  let product: Product | null = null;
  let loadFailed = false;

  try {
    product = await getProductById(id);
  } catch (error) {
    loadFailed =
      error instanceof Error && !/not found/i.test(error.message);
  }

  if (!product) {
    return (
      <ProductState
        locale={locale}
        title={
          loadFailed
            ? locale === "ar"
              ? "تعذر تحميل المنتج"
              : "Unable to load product"
            : locale === "ar"
              ? "المنتج غير متوفر"
              : "Product unavailable"
        }
        description={
          loadFailed
            ? locale === "ar"
              ? "حدث خطأ أثناء جلب بيانات المنتج. يرجى المحاولة مرة أخرى."
              : "Something went wrong while loading this product. Please try again."
            : locale === "ar"
              ? "هذا المنتج غير موجود أو لم يعد متاحاً."
              : "This product does not exist or is no longer available."
        }
      />
    );
  }

  return <ProductDetailsClient product={product} />;
}

function ProductState({
  locale,
  title,
  description,
}: {
  locale: string;
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-background px-5 py-20">
      <div className="mx-auto max-w-xl rounded-3xl border border-border bg-surface p-6 text-center sm:p-10">
        <h1 className="text-2xl font-semibold text-primary">{title}</h1>

        <p className="mt-3 text-sm leading-7 text-foreground/60">
          {description}
        </p>

        <Link
          href="/products"
          className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
        >
          {locale === "ar" ? "تصفح المنتجات" : "Browse Products"}
        </Link>
      </div>
    </main>
  );
}

function ProductDetailsSkeleton() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 h-4 w-40 animate-pulse rounded-full bg-muted" />

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="aspect-square animate-pulse rounded-3xl bg-muted" />

          <div className="space-y-4">
            <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
            <div className="h-10 w-3/4 animate-pulse rounded-full bg-muted" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-muted" />
            <div className="h-4 w-40 animate-pulse rounded-full bg-muted" />
            <div className="mt-8 space-y-3">
              <div className="h-4 w-full animate-pulse rounded-full bg-muted" />
              <div className="h-4 w-full animate-pulse rounded-full bg-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="mt-8 h-12 w-full animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      </div>
    </main>
  );
}
