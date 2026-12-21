
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const categories = [
  {
    id: "coffee",
    image: "/categories/Coffee1.jpg",
  },
  {
    id: "matcha",
    image: "/categories/Matcha.jpg",
  },
  {
    id: "equipment",
    image: "/categories/Equipment.jpg",
  },
] as const;

export default function FeaturedCategories() {
  const t = useTranslations("Categories");

  return (
    <section className="bg-background px-5 py-16 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Section Heading */}
        <div className="mb-12 text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-secondary">
            {t("subtitle")}
          </span>

          <h2 className="mt-3 text-3xl font-bold text-primary sm:text-4xl">
            {t("title")}
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-foreground/60 sm:text-base">
            {t("description")}
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={{
                pathname: "/products",
                query: { category: category.id },
              }}
              className="group overflow-hidden rounded-2xl bg-surface shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              {/* Image */}
              <div className="relative aspect-4/3 overflow-hidden">
                <Image
                  src={category.image}
                  alt={t(category.id)}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/20" />
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-bold text-primary">
                  {t(category.id)}
                </h3>

                <p className="mt-2 text-sm text-foreground/60">
                  {t(`${category.id}Description`)}
                </p>

                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-secondary">
                  {t("explore")}
                  <span aria-hidden="true" className="transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1">
                    →
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}
