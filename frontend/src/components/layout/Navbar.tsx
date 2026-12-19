
"use client";

import { useLocale, useTranslations } from "next-intl";
import { ShoppingBag } from "lucide-react";
import {
  Link,
  usePathname,
  useRouter,
} from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import LogoutButton from "@/components/auth/LogoutButton";
import { useCart } from "@/components/cart/CartProvider";
import { usePublicSettings } from "@/lib/usePublicSettings";

export default function Navbar() {
  const t = useTranslations("Navbar");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { itemCount } = useCart();
  const settings = usePublicSettings();

  const storeName = settings?.storeName?.trim() || "MIZAN";

  const switchLanguage = () => {
    const nextLocale = locale === "en" ? "ar" : "en";

    router.replace(pathname, {
      locale: nextLocale,
    });
  };

  const navLinks = [
    { label: t("home"), href: "/" },
    { label: t("shop"), href: "/products" },
    { label: t("about"), href: "/about" },
    { label: t("contact"), href: "/contact" },
  ];

  if (!authLoading && !user) {
    navLinks.push(
      { label: t("login"), href: "/login" },
      { label: t("register"), href: "/register" }
    );
  }

  const isAdminDashboard =
    pathname === "/admin" ||
    (pathname.startsWith("/admin/") && pathname !== "/admin/login");

  if (isAdminDashboard) {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur">
      {/* Announcement Bar */}
      <div className="bg-primary px-4 py-2 text-center text-xs tracking-wide text-white">
        {locale === "ar"
          ? "اكتشف قهوتك المفضلة — جودة صُنعت بعناية."
          : "Discover your perfect cup — Crafted with care."}
      </div>

      {/* Main Navbar */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="max-w-[11rem] truncate text-2xl font-bold tracking-[0.2em] text-primary sm:max-w-none"
        >
          {storeName}<span className="text-secondary">.</span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-7 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-foreground/80 transition hover:text-secondary"
            >
              {link.label}
            </Link>
          ))}

          {user && (
            <LogoutButton
              redirectTo="/"
              className="flex items-center gap-2 text-sm font-medium text-foreground/80 transition hover:text-secondary"
            />
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={switchLanguage}
            aria-label={
              locale === "en"
                ? "Switch to Arabic"
                : "Switch to English"
            }
            className="rounded-full border border-border px-3 py-2 text-xs font-bold text-primary transition hover:border-secondary hover:text-secondary"
          >
            {locale === "en" ? "AR" : "EN"}
          </button>

          {/* Cart */}
          <Link
            href="/cart"
            aria-label={`${t("cart")} (${itemCount})`}
            className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-sm font-medium text-primary transition hover:border-secondary hover:text-secondary"
          >
            <ShoppingBag size={17} />
            <span className="hidden sm:inline">{t("cart")}</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          </Link>

          {/* Mobile Menu */}
          <details className="relative lg:hidden">
            <summary className="list-none cursor-pointer text-2xl text-primary">
              ☰
            </summary>

            <div className="absolute end-0 top-12 flex w-52 flex-col gap-4 rounded-xl border border-border bg-surface p-5 shadow-lg">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium text-foreground transition hover:text-secondary"
                >
                  {link.label}
                </Link>
              ))}

              {user && (
                <LogoutButton
                  redirectTo="/"
                  className="flex w-full items-center gap-2 text-sm font-medium text-foreground transition hover:text-secondary"
                />
              )}

              <Link
                href="/cart"
                className="flex items-center justify-between text-sm font-medium text-foreground transition hover:text-secondary"
              >
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag size={16} />
                  {t("cart")}
                </span>
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              </Link>
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}
