import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  Check,
  Coffee,
  Leaf,
  Scale,
  Sparkles,
  Wrench,
} from "lucide-react";

import { Link } from "@/i18n/navigation";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "AboutPage",
  });

  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function AboutPage({ params }: Props) {
  const { locale } = await params;

  setRequestLocale(locale);

  const t = await getTranslations({
    locale,
    namespace: "AboutPage",
  });

  const values = [
    {
      icon: Sparkles,
      title: t("value1Title"),
      description: t("value1Description"),
    },
    {
      icon: Coffee,
      title: t("value2Title"),
      description: t("value2Description"),
    },
    {
      icon: Scale,
      title: t("value3Title"),
      description: t("value3Description"),
    },
  ];

  const collections = [
    {
      icon: Coffee,
      title: t("coffeeTitle"),
      description: t("coffeeDescription"),
      href: {
        pathname: "/products" as const,
        query: { category: "coffee" },
      },
    },
    {
      icon: Leaf,
      title: t("matchaTitle"),
      description: t("matchaDescription"),
      href: {
        pathname: "/products" as const,
        query: { category: "matcha" },
      },
    },
    {
      icon: Wrench,
      title: t("equipmentTitle"),
      description: t("equipmentDescription"),
      href: {
        pathname: "/products" as const,
        query: { category: "equipment" },
      },
    },
  ];

  const promises = [
    t("promise1"),
    t("promise2"),
    t("promise3"),
    t("promise4"),
  ];

  return (
    <main className="bg-background">
      {/* Hero */}
      <section className="px-5 pb-20 pt-14 sm:pt-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
              {t("eyebrow")}
            </span>

            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-primary sm:text-5xl">
              {t("title")}
            </h1>

            <p className="mt-6 max-w-xl text-sm leading-8 text-foreground/70 sm:text-base">
              {t("intro")}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/products"
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
              >
                {t("shopCta")}
                <ArrowUpRight size={16} aria-hidden="true" className="rtl:-scale-x-100" />
              </Link>

              <Link
                href={{
                  pathname: "/products",
                  query: { category: "matcha" },
                }}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-border bg-surface px-7 py-3.5 text-sm font-semibold text-primary transition hover:border-secondary hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
              >
                {t("matchaCta")}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl pb-5">
            <div className="relative aspect-4/3 overflow-hidden rounded-3xl border border-border bg-muted">
              <Image
                src="/mizan-hero.png"
                alt={t("imageAlt")}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>

            <div className="absolute -bottom-1 -end-3 rounded-2xl bg-secondary px-6 py-5 text-white shadow-lg sm:-end-5">
              <p className="text-2xl font-bold tracking-[0.18em]">
                {t("badgeTitle")}
              </p>
              <p className="mt-1 text-[11px] tracking-wider">
                {t("badgeText")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Story */}
      <section
        aria-labelledby="about-story"
        className="border-y border-border bg-surface px-5 py-20 lg:px-8"
      >
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
              {t("storyLabel")}
            </span>

            <h2
              id="about-story"
              className="mt-4 text-3xl font-bold leading-tight text-primary sm:text-4xl"
            >
              {t("storyTitle")}
            </h2>
          </div>

          <div>
            <div className="space-y-5 text-sm leading-8 text-foreground/70 sm:text-base">
              <p>{t("storyP1")}</p>
              <p>{t("storyP2")}</p>
            </div>

            <blockquote className="mt-8 flex items-start gap-4 rounded-2xl border border-border bg-background p-6">
              <Scale
                size={22}
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-secondary"
              />

              <p className="text-lg font-medium leading-8 text-primary">
                {t("storyQuote")}
              </p>
            </blockquote>
          </div>
        </div>
      </section>

      {/* Mission and values */}
      <section
        aria-labelledby="about-mission"
        className="px-5 py-20 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
              {t("missionLabel")}
            </span>

            <h2
              id="about-mission"
              className="mt-4 text-3xl font-bold leading-tight text-primary sm:text-4xl"
            >
              {t("missionTitle")}
            </h2>

            <p className="mt-5 text-sm leading-8 text-foreground/70 sm:text-base">
              {t("missionDescription")}
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {values.map((value) => {
              const Icon = value.icon;

              return (
                <article
                  key={value.title}
                  className="rounded-3xl border border-border bg-surface p-6"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary/10 text-secondary">
                    <Icon size={20} aria-hidden="true" />
                  </span>

                  <h3 className="mt-5 text-lg font-semibold text-primary">
                    {value.title}
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-foreground/60">
                    {value.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* What we offer */}
      <section
        aria-labelledby="about-collection"
        className="border-y border-border bg-surface px-5 py-20 lg:px-8"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
                {t("collectionLabel")}
              </span>

              <h2
                id="about-collection"
                className="mt-4 text-3xl font-bold leading-tight text-primary sm:text-4xl"
              >
                {t("collectionTitle")}
              </h2>
            </div>

            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-secondary transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {t("shopCta")}
              <ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {collections.map((collection) => {
              const Icon = collection.icon;

              return (
                <Link
                  key={collection.title}
                  href={collection.href}
                  className="group flex h-full flex-col rounded-3xl border border-border bg-background p-7 transition hover:-translate-y-1 hover:border-secondary hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white">
                    <Icon size={21} aria-hidden="true" />
                  </span>

                  <h3 className="mt-6 text-xl font-semibold text-primary">
                    {collection.title}
                  </h3>

                  <p className="mt-3 flex-1 text-sm leading-7 text-foreground/60">
                    {collection.description}
                  </p>

                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-secondary">
                    {t("explore")}
                    <ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Promise */}
      <section
        aria-labelledby="about-promise"
        className="px-5 py-20 lg:px-8"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-secondary">
              {t("promiseLabel")}
            </span>

            <h2
              id="about-promise"
              className="mt-4 text-3xl font-bold leading-tight text-primary sm:text-4xl"
            >
              {t("promiseTitle")}
            </h2>

            <p className="mt-5 text-sm leading-8 text-foreground/70 sm:text-base">
              {t("promiseDescription")}
            </p>

            <ul className="mt-7 space-y-4">
              {promises.map((promise) => (
                <li key={promise} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                    <Check size={14} aria-hidden="true" />
                  </span>

                  <span className="text-sm leading-6 text-foreground/75">
                    {promise}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl bg-primary p-8 text-white sm:p-10">
            <Scale size={30} aria-hidden="true" className="text-secondary" />

            <p className="mt-6 text-2xl font-semibold leading-snug sm:text-3xl">
              {t("storyQuote")}
            </p>

            <p className="mt-5 text-sm leading-7 text-white/65">
              {t("missionDescription")}
            </p>

            <Link
              href="/products"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary transition hover:bg-secondary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              {t("shopCta")}
              <ArrowUpRight size={15} aria-hidden="true" className="rtl:-scale-x-100" />
            </Link>
          </div>
        </div>
      </section>

      {/* Closing call to action */}
      <section className="px-5 pb-20 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-3xl bg-secondary px-6 py-14 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t("ctaTitle")}
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/80 sm:text-base">
            {t("ctaDescription")}
          </p>

          <Link
            href="/products"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-secondary"
          >
            {t("ctaButton")}
            <ArrowUpRight size={16} aria-hidden="true" className="rtl:-scale-x-100" />
          </Link>
        </div>
      </section>
    </main>
  );
}
