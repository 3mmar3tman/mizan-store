
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function HeroSection() {
  const t = useTranslations("Hero");
  const locale = useLocale();
  const isArabic = locale === "ar";

  return (
    <section className="overflow-hidden bg-background">
      <div className="mx-auto grid min-h-162.5 max-w-7xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:px-8 lg:py-20">

        {/* Hero Content */}
        <div className="order-2 space-y-7 lg:order-1">
          <span className="inline-block rounded-full bg-secondary/10 px-4 py-2 text-xs font-semibold tracking-[0.2em] text-secondary">
            {t("subtitle")}
          </span>

          <h1 className="max-w-xl text-5xl font-bold leading-[1.15] tracking-tight text-primary sm:text-6xl lg:text-7xl">
            {isArabic ? (
              <>
                اكتشف
                <span className="block text-secondary">
                  مذاقك المفضل.
                </span>
              </>
            ) : (
              <>
                Find Your
                <span className="block text-secondary">
                  Perfect Blend.
                </span>
              </>
            )}
          </h1>

          <p className="max-w-lg text-base leading-8 text-foreground/70 sm:text-lg">
            {t("description")}
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <Link
              href="/products"
              className="rounded-full bg-primary px-8 py-4 text-sm font-semibold text-white transition hover:bg-secondary"
            >
              {t("shop")}
            </Link>

            <Link
              href="/products?category=matcha"
              className="rounded-full border border-primary/20 px-8 py-4 text-sm font-semibold text-primary transition hover:border-secondary hover:text-secondary"
            >
              {t("matcha")}
            </Link>
          </div>

          {/* Small Features */}
          <div className="flex flex-wrap gap-8 border-t border-border pt-8">
            <div>
              <p className="text-xl font-bold text-primary">
                {isArabic ? "فاخر" : "Premium"}
              </p>
              <p className="mt-1 text-xs text-foreground/60">
                {isArabic ? "جودة مختارة" : "Selected Quality"}
              </p>
            </div>

            <div>
              <p className="text-xl font-bold text-primary">
                {isArabic ? "طازج" : "Fresh"}
              </p>
              <p className="mt-1 text-xs text-foreground/60">
                {isArabic ? "مصادر بعناية" : "Carefully Sourced"}
              </p>
            </div>

            <div>
              <p className="text-xl font-bold text-primary">MIZAN</p>
              <p className="mt-1 text-xs text-foreground/60">
                {isArabic ? "للحظاتك المميزة" : "Made for Your Moments"}
              </p>
            </div>
          </div>
        </div>

        {/* Hero Image */}
        <div className="order-1 lg:order-2">
          <div className="relative aspect-4/3 w-full overflow-hidden rounded-3xl shadow-xl lg:aspect-5/6">
            <Image
              src="/mizan-hero2.webp"
              alt={
                isArabic
                  ? "قهوة ميزان المختصة ومشروبات الماتشا الفاخرة"
                  : "MIZAN specialty coffee and premium matcha drinks"
              }
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />

            <div className="absolute bottom-5 start-5 rounded-2xl bg-white/90 px-5 py-4 shadow-lg backdrop-blur-sm">
              <p className="text-xs font-medium text-secondary">
                {isArabic ? "طقوسك اليومية" : "YOUR DAILY RITUAL"}
              </p>
              <p className="mt-1 text-lg font-bold text-primary">
                {isArabic ? "تذوق التوازن." : "Taste the Balance."}
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
