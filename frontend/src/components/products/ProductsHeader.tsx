
"use client";

import { useLocale } from "next-intl";

type ProductsHeaderProps = {
  totalProducts?: number;
};

export default function ProductsHeader({
  totalProducts = 0,
}: ProductsHeaderProps) {
  const locale = useLocale();
  const isArabic = locale === "ar";

  return (
    <section className="relative overflow-hidden rounded-3xl bg-primary px-6 py-14 text-white sm:px-10 sm:py-20">
      {/* Decorative Background */}
      <div className="absolute -inset-s-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
      <div className="absolute -inset-e-8 -top-16 h-56 w-56 rounded-full border border-white/10" />

      <div className="relative z-10 max-w-2xl">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-secondary">
          {isArabic ? "اكتشف مجموعتنا" : "Discover Our Collection"}
        </p>

        <h1 className="text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
          {isArabic ? (
            <>
              اكتشف عالم
              <span className="block text-secondary">MIZAN</span>
            </>
          ) : (
            <>
              Find Your
              <span className="block text-secondary">Perfect Balance</span>
            </>
          )}
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-7 text-white/65 sm:text-base">
          {isArabic
            ? "استكشف مجموعتنا المختارة من القهوة المختصة والماتشا والمعدات، واكتشف ما يناسب ذوقك."
            : "Explore our curated collection of specialty coffee, matcha, and brewing equipment. Find everything you need to create your perfect ritual."}
        </p>

        <div className="mt-8 flex items-center gap-3">
          <span className="text-3xl font-semibold tabular-nums">
            {totalProducts}
          </span>

          <span className="text-sm text-white/60">
            {isArabic ? "منتج متاح" : "Products Available"}
          </span>
        </div>
      </div>
    </section>
  );
}
