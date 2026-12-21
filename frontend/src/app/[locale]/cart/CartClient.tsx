"use client";

import { useState } from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";

import { useCart } from "@/components/cart/CartProvider";
import type { CartItem } from "@/services/cart.service";

export default function CartClient() {
  const isArabic = useLocale() === "ar";
  const {
    items,
    subtotal,
    loading,
    authenticated,
    error,
    refresh,
    updateItem,
    removeItem,
  } = useCart();

  const [pendingProductId, setPendingProductId] = useState<string | null>(
    null
  );
  const [actionError, setActionError] = useState("");

  const formatPrice = (value: number) =>
    new Intl.NumberFormat(isArabic ? "ar-EG" : "en-EG", {
      style: "currency",
      currency: "EGP",
      maximumFractionDigits: 0,
    }).format(value);

  const handleUpdate = async (item: CartItem, quantity: number) => {
    if (!item.product) return;

    try {
      setPendingProductId(item.product._id);
      setActionError("");

      await updateItem(item.product._id, quantity);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isArabic
            ? "تعذر تحديث الكمية."
            : "Failed to update quantity."
      );
    } finally {
      setPendingProductId(null);
    }
  };

  const handleRemove = async (item: CartItem) => {
    if (!item.product) return;

    try {
      setPendingProductId(item.product._id);
      setActionError("");

      await removeItem(item.product._id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isArabic
            ? "تعذر إزالة المنتج."
            : "Failed to remove product."
      );
    } finally {
      setPendingProductId(null);
    }
  };

  return (
    <main className="min-h-screen bg-background px-5 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-secondary rtl:tracking-normal">
            {isArabic ? "ميزان" : "MIZAN"}
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
            {isArabic ? "سلة التسوق" : "Shopping Cart"}
          </h1>

          <p className="mt-2 text-sm text-foreground/60">
            {isArabic
              ? "راجع منتجاتك وعدّل الكميات قبل إتمام الطلب."
              : "Review your items and adjust quantities before checkout."}
          </p>
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className="h-32 animate-pulse rounded-2xl border border-border bg-surface"
                />
              ))}
            </div>

            <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-10 text-center">
            <p className="text-sm text-red-700">{error}</p>

            <button
              type="button"
              onClick={() => refresh()}
              className="mt-5 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-secondary"
            >
              {isArabic ? "إعادة المحاولة" : "Try again"}
            </button>
          </div>
        ) : !authenticated ? (
          <EmptyState
            isArabic={isArabic}
            title={
              isArabic
                ? "سجّل الدخول لعرض سلة التسوق"
                : "Sign in to view your cart"
            }
            description={
              isArabic
                ? "يتم حفظ سلة التسوق في حسابك. سجّل الدخول لإضافة المنتجات وإتمام الطلب."
                : "Your cart is saved to your account. Sign in to add items and continue to checkout."
            }
          />
        ) : items.length === 0 ? (
          <EmptyState
            isArabic={isArabic}
            title={isArabic ? "سلة التسوق فارغة" : "Your cart is empty"}
            description={
              isArabic
                ? "اكتشف مجموعتنا وأضف منتجاتك المفضلة إلى السلة."
                : "Discover our collection and add your favorite products to the cart."
            }
          />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="min-w-0 space-y-4">
              {actionError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {actionError}
                </p>
              )}

              {items.map((item) => {
                const product = item.product;

                if (!product) {
                  return null;
                }

                const isPending = pendingProductId === product._id;
                const isPurchasable =
                  product.isActive !== false && (product.stock ?? 0) > 0;
                const imageUrl = product.images?.[0];

                return (
                  <article
                    key={product._id}
                    className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row">
                      <Link
                        href={`/products/${product._id}`}
                        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted"
                      >
                        {imageUrl ? (
                          <Image
                            src={imageUrl}
                            alt={product.name}
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center text-foreground/35">
                            <ShoppingBag size={22} />
                          </span>
                        )}
                      </Link>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${product._id}`}
                            className="line-clamp-1 font-semibold text-primary transition hover:text-secondary"
                          >
                            {product.name}
                          </Link>

                          <p className="mt-1 text-sm text-foreground/55">
                            {formatPrice(product.price)}
                          </p>

                          {!isPurchasable && (
                            <p className="mt-2 text-xs font-medium text-red-600">
                              {isArabic
                                ? "هذا المنتج غير متوفر حالياً."
                                : "This product is currently unavailable."}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-nowrap sm:flex-col sm:items-end sm:gap-4">
                          <div className="flex items-center rounded-full border border-border">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdate(item, item.quantity - 1)
                              }
                              disabled={
                                isPending ||
                                !isPurchasable ||
                                item.quantity <= 1
                              }
                              aria-label={
                                isArabic
                                  ? "تقليل الكمية"
                                  : "Decrease quantity"
                              }
                              className="flex h-11 w-11 items-center justify-center rounded-full text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus size={15} />
                            </button>

                            <span className="w-9 text-center text-sm font-semibold tabular-nums">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdate(item, item.quantity + 1)
                              }
                              disabled={
                                isPending ||
                                !isPurchasable ||
                                item.quantity >= (product.stock ?? 0)
                              }
                              aria-label={
                                isArabic ? "زيادة الكمية" : "Increase quantity"
                              }
                              className="flex h-11 w-11 items-center justify-center rounded-full text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Plus size={15} />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-sm font-semibold text-primary">
                              {formatPrice(product.price * item.quantity)}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleRemove(item)}
                              disabled={isPending}
                              aria-label={
                                isArabic ? "إزالة المنتج" : "Remove product"
                              }
                              className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/45 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="min-w-0 rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-28">
              <h2 className="text-lg font-semibold text-primary">
                {isArabic ? "ملخص الطلب" : "Order Summary"}
              </h2>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-foreground/60">
                    {isArabic ? "المجموع الفرعي" : "Subtotal"}
                  </dt>
                  <dd className="font-medium text-primary">
                    {formatPrice(subtotal)}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <dt className="text-foreground/60">
                    {isArabic ? "التوصيل" : "Delivery"}
                  </dt>
                  <dd className="font-medium text-secondary">
                    {isArabic ? "مجاني" : "Free"}
                  </dd>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-3 text-base">
                  <dt className="font-semibold text-primary">
                    {isArabic ? "الإجمالي" : "Total"}
                  </dt>
                  <dd className="font-bold text-primary">
                    {formatPrice(subtotal)}
                  </dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
              >
                {isArabic ? "إتمام الطلب" : "Proceed to Checkout"}
              </Link>

              <Link
                href="/products"
                className="mt-3 flex w-full items-center justify-center rounded-full border border-border px-6 py-3 text-sm font-semibold text-primary transition hover:border-secondary hover:text-secondary"
              >
                {isArabic ? "متابعة التسوق" : "Continue Shopping"}
              </Link>

              <p className="mt-4 text-center text-xs text-foreground/45">
                {isArabic
                  ? "الدفع عند الاستلام"
                  : "Cash on delivery"}
              </p>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function EmptyState({
  isArabic,
  title,
  description,
}: {
  isArabic: boolean;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-20 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-muted text-primary">
        <ShoppingBag size={26} />
      </div>

      <h2 className="mt-5 text-xl font-semibold text-primary">{title}</h2>

      <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-foreground/55">
        {description}
      </p>

      <Link
        href="/products"
        className="mt-7 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
      >
        {isArabic ? "تصفح المنتجات" : "Browse Products"}
      </Link>
    </div>
  );
}
