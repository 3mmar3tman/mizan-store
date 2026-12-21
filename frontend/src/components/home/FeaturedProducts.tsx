
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function FeaturedProducts() {
  const t = useTranslations("FeaturedProducts");

  return (
    <section className="bg-surface px-5 py-16 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
              {t("subtitle")}
            </span>

            <h2 className="mt-3 text-3xl font-bold text-primary sm:text-4xl">
              {t("title")}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-7 text-foreground/60">
              {t("description")}
            </p>
          </div>

          <Link
            href="/products"
            className="text-sm font-semibold text-secondary transition hover:text-primary"
          >
            {t("viewAll")} <span aria-hidden="true" className="inline-block rtl:rotate-180">→</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-border bg-background px-6 py-16 text-center">
          <h3 className="text-lg font-semibold text-primary">
            {t("discover")}
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-foreground/60">
            {t("emptyDescription")}
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-semibold text-white transition hover:bg-secondary"
          >
            {t("explore")}
          </Link>
        </div>
      </div>
    </section>
  );
}
