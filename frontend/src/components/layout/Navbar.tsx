
"use client";

import { useEffect, useRef } from "react";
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
  const mobileMenuRef = useRef<HTMLDetailsElement>(null);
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

  useEffect(() => {
    mobileMenuRef.current?.removeAttribute("open");
  }, [pathname]);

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
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-4 lg:gap-6 lg:px-8">
        {/* Logo */}
        <Link
          href="/"
          className="min-w-0 max-w-[9rem] truncate text-xl font-bold tracking-[0.2em] text-primary min-[390px]:max-w-[11rem] sm:text-2xl lg:max-w-[14rem] xl:max-w-none"
        >
          {storeName}<span className="text-secondary">.</span>
        </Link>

        {/* Desktop Links */}
        <div className="hidden items-center gap-5 lg:flex xl:gap-7">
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
        <div className="flex shrink-0 items-center gap-1.5 min-[390px]:gap-2 sm:gap-4">
          {/* Language Switcher */}
          <button
            type="button"
            onClick={switchLanguage}
            aria-label={
              locale === "en"
                ? "Switch to Arabic"
                : "Switch to English"
            }
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-border px-3 py-2 text-xs font-bold text-primary transition hover:border-secondary hover:text-secondary"
          >
            {locale === "en" ? "AR" : "EN"}
          </button>

          {/* Cart */}
          <Link
            href="/cart"
            aria-label={`${t("cart")} (${itemCount})`}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-2.5 py-2 text-sm font-medium text-primary transition hover:border-secondary hover:text-secondary sm:px-3"
          >
            <ShoppingBag size={17} />
            <span className="hidden sm:inline">{t("cart")}</span>
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
              {itemCount > 99 ? "99+" : itemCount}
            </span>
          </Link>

          {/* Mobile Menu */}
          <details ref={mobileMenuRef} className="relative lg:hidden">
            <summary
              aria-label={locale === "ar" ? "فتح قائمة التنقل" : "Open navigation menu"}
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full text-2xl text-primary transition hover:bg-muted"
            >
              ☰
            </summary>

            <div className="absolute end-0 top-12 flex max-h-[calc(100dvh-8rem)] w-52 max-w-[calc(100vw-2.5rem)] flex-col gap-4 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-5 shadow-lg">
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
