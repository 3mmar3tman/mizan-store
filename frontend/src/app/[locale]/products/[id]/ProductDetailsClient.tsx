"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, Minus, Plus } from "lucide-react";

import type { Product } from "@/services/product.service";
import AddToCartButton from "@/components/products/AddToCartButton";

type ProductDetailsClientProps = {
  product: Product;
};

export default function ProductDetailsClient({
  product,
}: ProductDetailsClientProps) {
  const isArabic = useLocale() === "ar";
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const images = product.images?.filter(Boolean) ?? [];
  const activeImage = images[selectedImage] || images[0];
  const isAvailable = product.stock > 0;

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
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/products"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-foreground/60 transition hover:text-primary"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          {isArabic ? "العودة إلى المنتجات" : "Back to Products"}
        </Link>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square overflow-hidden rounded-3xl border border-border bg-muted">
              {activeImage ? (
                <Image
                  src={activeImage}
                  alt={product.name}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-foreground/40">
                  {isArabic ? "لا توجد صورة" : "No image available"}
                </div>
              )}

              {!isAvailable && (
                <span className="absolute top-4 rounded-full bg-primary px-4 py-2 text-xs font-medium text-white inset-s-4">
                  {isArabic ? "نفد المخزون" : "Out of Stock"}
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-3">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(index)}
                    aria-label={
                      isArabic
                        ? `عرض الصورة ${index + 1}`
                        : `View image ${index + 1}`
                    }
                    aria-pressed={selectedImage === index}
                    className={`relative h-20 w-20 overflow-hidden rounded-xl border-2 bg-muted transition ${
                      selectedImage === index
                        ? "border-secondary"
                        : "border-transparent hover:border-border"
                    }`}
                  >
                    <Image
                      src={image}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex min-w-0 flex-col">
            <span className="w-fit rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-primary">
              {categoryLabels[product.category] || product.category}
            </span>

            <h1 className="mt-4 break-words text-3xl font-semibold leading-tight text-primary sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-4 break-words text-2xl font-bold text-primary">
              {formattedPrice}
            </p>

            <p
              className={`mt-3 inline-flex w-fit items-center gap-2 text-sm font-medium ${
                isAvailable ? "text-secondary" : "text-red-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isAvailable ? "bg-secondary" : "bg-red-600"
                }`}
              />
              {isAvailable
                ? isArabic
                  ? `متوفر (${product.stock} قطعة)`
                  : `In Stock (${product.stock} available)`
                : isArabic
                  ? "غير متوفر حالياً"
                  : "Currently unavailable"}
            </p>

            <div className="mt-6 border-t border-border pt-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-foreground/50">
                {isArabic ? "الوصف" : "Description"}
              </h2>

              <p className="mt-3 whitespace-pre-line break-words text-sm leading-7 text-foreground/70 sm:text-base">
                {product.description}
              </p>
            </div>

            <div className="mt-8 space-y-5 border-t border-border pt-6">
              {isAvailable && (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="text-sm font-medium text-foreground/70">
                    {isArabic ? "الكمية" : "Quantity"}
                  </span>

                  <div className="flex items-center rounded-full border border-border bg-surface">
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((current) => Math.max(1, current - 1))
                      }
                      disabled={quantity <= 1}
                      aria-label={isArabic ? "تقليل الكمية" : "Decrease quantity"}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Minus size={16} />
                    </button>

                    <span className="w-10 text-center text-sm font-semibold tabular-nums">
                      {quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((current) =>
                          Math.min(product.stock, current + 1)
                        )
                      }
                      disabled={quantity >= product.stock}
                      aria-label={isArabic ? "زيادة الكمية" : "Increase quantity"}
                      className="flex h-11 w-11 items-center justify-center rounded-full text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>
              )}

              <AddToCartButton
                productId={product._id}
                stock={product.stock}
                quantity={quantity}
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
