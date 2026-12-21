
"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import LogoutButton from "@/components/auth/LogoutButton";
import { usePublicSettings } from "@/lib/usePublicSettings";

export default function Footer() {
  const t = useTranslations("Footer");
  const nav = useTranslations("Navbar");
  const categories = useTranslations("Categories");
  const locale = useLocale();
  const pathname = usePathname();
  const { user, loading: authLoading } = useAuth();
  const settings = usePublicSettings();

  const storeName = settings?.storeName?.trim() || "MIZAN";
  const storedDescription =
    locale === "ar"
      ? settings?.storeDescription?.ar
      : settings?.storeDescription?.en;
  const description = storedDescription?.trim() || t("description");

  const quickLinks = [
    { label: nav("home"), href: "/" },
    { label: nav("shop"), href: "/products" },
    { label: nav("about"), href: "/about" },
    { label: nav("contact"), href: "/contact" },
  ];

  if (!authLoading && !user) {
    quickLinks.push(
      { label: nav("login"), href: "/login" },
      { label: nav("register"), href: "/register" }
    );
  }

  const shopLinks = [
    {
      label: categories("coffee"),
      href: {
        pathname: "/products" as const,
        query: { category: "coffee" },
      },
    },
    {
      label: categories("matcha"),
      href: {
        pathname: "/products" as const,
        query: { category: "matcha" },
      },
    },
    {
      label: categories("equipment"),
      href: {
        pathname: "/products" as const,
        query: { category: "equipment" },
      },
    },
  ];

  const isAdminDashboard =
    pathname === "/admin" ||
    (pathname.startsWith("/admin/") && pathname !== "/admin/login");

  if (isAdminDashboard) {
    return null;
  }

  return (
    <footer className="bg-primary px-5 pb-6 pt-16 text-white lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-12 border-b border-white/15 pb-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link
              href="/"
              className="inline-block max-w-full truncate text-3xl font-bold tracking-[0.2em]"
            >
              {storeName}
            </Link>

            <p className="mt-5 max-w-xs break-words text-sm leading-7 text-white/65">
              {description}
            </p>

            <p className="mt-5 text-xs font-medium tracking-widest text-secondary">
              {t("tagline")}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">
              {t("quickLinks")}
            </h3>

            <ul className="mt-6 space-y-4">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/65 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}

              {user && (
                <li>
                  <LogoutButton
                    redirectTo="/"
                    className="flex items-center gap-2 text-sm text-white/65 transition hover:text-white"
                  />
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">
              {t("categories")}
            </h3>

            <ul className="mt-6 space-y-4">
              {shopLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-sm text-white/65 transition hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider">
              {t("contact")}
            </h3>

            <div className="mt-6 space-y-4 text-sm text-white/65">
              <p>{t("contactDescription")}</p>

              <Link
                href="/contact"
                className="inline-block text-white underline underline-offset-4 transition hover:text-secondary"
              >
                {t("contactButton")}
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 pt-6 text-center sm:flex-row sm:text-start">
          <p className="min-w-0 break-words text-xs text-white/50">
            © 2026 {storeName}. {t("copyright")}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-white/50 sm:justify-end">
            <p>{t("madeFor")}</p>

            <span aria-hidden="true" className="text-white/25">
              ·
            </span>

            <Link
              href="/admin/login"
              className="transition hover:text-white/80"
            >
              {t("adminLogin")}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
