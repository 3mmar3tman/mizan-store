"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { Check, Loader2, ShoppingBag } from "lucide-react";

import { useCart } from "@/components/cart/CartProvider";
import { CartAuthError } from "@/services/cart.service";

type AddToCartButtonProps = {
  productId: string;
  stock: number;
  quantity?: number;
  className?: string;
};

type Status = "idle" | "loading" | "added" | "error";

export default function AddToCartButton({
  productId,
  stock,
  quantity = 1,
  className = "",
}: AddToCartButtonProps) {
  const isArabic = useLocale() === "ar";
  const { addItem } = useCart();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const isOutOfStock = stock <= 0;

  useEffect(() => {
    if (status !== "added") {
      return;
    }

    const timer = setTimeout(() => setStatus("idle"), 2000);

    return () => clearTimeout(timer);
  }, [status]);

  const handleAddToCart = async () => {
    if (isOutOfStock || status === "loading") {
      return;
    }

    try {
      setStatus("loading");
      setError("");

      await addItem(productId, quantity);

      setStatus("added");
    } catch (err) {
      setStatus("error");

      if (err instanceof CartAuthError) {
        setError(
          isArabic
            ? "يرجى تسجيل الدخول لاستخدام سلة التسوق."
            : "Please sign in to use your cart."
        );
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : isArabic
            ? "تعذر إضافة المنتج إلى السلة."
            : "Failed to add product to cart."
      );
    }
  };

  const label = isOutOfStock
    ? isArabic
      ? "نفد المخزون"
      : "Out of Stock"
    : status === "loading"
      ? isArabic
        ? "جاري الإضافة..."
        : "Adding..."
      : status === "added"
        ? isArabic
          ? "تمت الإضافة"
          : "Added to Cart"
        : isArabic
          ? "أضف إلى السلة"
          : "Add to Cart";

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={isOutOfStock || status === "loading"}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-3 py-3 text-center text-sm font-semibold text-white transition hover:bg-secondary disabled:cursor-not-allowed disabled:bg-foreground/25 sm:px-6"
      >
        {isOutOfStock ? (
          <ShoppingBag size={17} />
        ) : status === "loading" ? (
          <Loader2 size={17} className="animate-spin" />
        ) : status === "added" ? (
          <Check size={17} />
        ) : (
          <ShoppingBag size={17} />
        )}

        {label}
      </button>

      {error && (
        <p className="mt-2 text-xs leading-5 text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
