
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function AboutSection() {
  const t = useTranslations("About");

  return (
    <section className="bg-background px-5 py-16 sm:py-20 lg:px-8">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
        <div className="relative mx-auto w-full max-w-xl">
          <div className="relative aspect-4/3 overflow-hidden rounded-3xl">
            <Image
              src="/mizan-hero.png"
              alt="MIZAN specialty coffee and matcha"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>

          <div className="absolute -bottom-5 -end-3 rounded-2xl bg-secondary px-6 py-5 text-white shadow-lg sm:-end-5">
            <p className="text-3xl font-bold">MIZAN</p>
            <p className="mt-1 text-xs tracking-wider">
              {t("subtitle")}
            </p>
          </div>
        </div>

        <div className="pt-5 lg:ps-8">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
            {t("subtitle")}
          </span>

          <h2 className="mt-4 text-3xl font-bold leading-tight text-primary sm:text-4xl">
            {t("title")}
          </h2>

          <p className="mt-6 text-sm leading-8 text-foreground/70 sm:text-base">
            {t("description")}
          </p>

          <p className="mt-4 text-sm leading-8 text-foreground/70 sm:text-base">
            {t("secondDescription")}
          </p>

          <Link
            href="/about"
            className="mt-8 inline-flex rounded-full bg-primary px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-secondary"
          >
            {t("button")}
          </Link>
        </div>
      </div>
    </section>
  );
}
