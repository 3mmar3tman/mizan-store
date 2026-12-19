"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";

import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";

type LogoutButtonProps = {
  redirectTo: "/" | "/admin/login";
  className?: string;
};

export default function LogoutButton({
  redirectTo,
  className = "",
}: LogoutButtonProps) {
  const t = useTranslations("Navbar");
  const router = useRouter();
  const { logout } = useAuth();
  const { refresh: refreshCart } = useCart();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    if (pending) return;

    setPending(true);
    setError("");

    try {
      await logout();
    } catch {
      // Keep the current session state when the backend cannot clear it.
      setError(t("logoutError"));
      setPending(false);
      return;
    }

    // Cart synchronization is best-effort after the session has been cleared.
    await refreshCart().catch(() => undefined);

    router.replace(redirectTo);
    router.refresh();
    setPending(false);
  };

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        aria-busy={pending}
        className={`${className} disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <LogOut size={17} aria-hidden="true" />
        {pending ? t("loggingOut") : t("logout")}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}
