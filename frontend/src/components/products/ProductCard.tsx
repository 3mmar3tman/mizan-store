"use client";

import Image from "next/image";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowUpRight } from "lucide-react";
import type { Product } from "@/services/product.service";
import AddToCartButton from "./AddToCartButton";

type ProductCardProps = {
  product: Product;
};

export default function ProductCard({ product }: ProductCardProps) {
  const locale = useLocale();
  const isArabic = locale === "ar";
  const isAvailable = product.stock > 0;
  const imageUrl = product.images?.[0];

  const categoryLabels: Record<string, string> = {
    coffee: isArabic ? "قهوة" : "Coffee",
    matcha: isArabic ? "ماتشا" : "Matcha",
    equipment: isArabic ? "معدات" : "Equipment",
  };

  const formattedPrice = new Intl.NumberFormat(
    isArabic ? "ar-EG" : "en-EG",
    {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 0,
    }
  ).format(product.price);

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      {/* Full-card link; the Add to Cart button sits above it. */}
      <Link
        href={`/products/${product._id}`}
        aria-label={
          isArabic
            ? `عرض تفاصيل ${product.name}`
            : `View ${product.name} details`
        }
        className="absolute inset-0 z-10 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      />

      <div className="relative aspect-4/4.5 overflow-hidden bg-muted">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-foreground/40">
            {isArabic ? "لا توجد صورة" : "No image available"}
          </div>
        )}

        <span className="absolute inset-s-4 top-4 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium text-primary backdrop-blur">
          {categoryLabels[product.category] || product.category}
        </span>

        {!isAvailable && (
          <span className="absolute bottom-4 inset-s-4 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-white">
            {isArabic ? "نفد المخزون" : "Out of stock"}
          </span>
        )}

        <span className="pointer-events-none absolute bottom-4 inset-e-4 flex h-10 w-10 items-center justify-center rounded-full bg-background text-primary opacity-0 shadow-md transition group-hover:opacity-100">
          <ArrowUpRight size={18} className="rtl:-scale-x-100" />
        </span>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex min-h-20 flex-col justify-between gap-2">
          <h3 className="line-clamp-1 break-words text-base font-semibold text-primary transition group-hover:text-secondary sm:text-lg">
            {product.name}
          </h3>

          <p className="line-clamp-2 break-words text-xs leading-6 text-foreground/55 sm:text-sm">
            {product.description}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <div className="min-w-0">
            <span className="text-lg font-bold text-primary">
              {formattedPrice}
            </span>

            {isAvailable && (
              <p className="mt-1 text-xs text-secondary">
                {isArabic ? "متوفر" : "In Stock"}
              </p>
            )}
          </div>

          <ArrowUpRight
            size={18}
            aria-hidden="true"
            className="shrink-0 text-primary/40 transition group-hover:text-secondary rtl:-scale-x-100"
          />
        </div>

        <div className="relative z-20 mt-4">
          <AddToCartButton
            productId={product._id}
            stock={product.stock}
          />
        </div>
      </div>
    </article>
  );
}
