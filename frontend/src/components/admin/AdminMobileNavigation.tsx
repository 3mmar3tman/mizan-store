"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

import LogoutButton from "@/components/auth/LogoutButton";
import {
  AdminBrand,
  AdminNavigationLinks,
} from "@/components/admin/AdminNavigation";

export default function AdminMobileNavigation() {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Open admin navigation"
        aria-expanded={open}
        aria-controls="admin-mobile-navigation"
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#e8e5dd] text-gray-600 transition hover:bg-[#f2f3ed] hover:text-[#344536] lg:hidden"
      >
        <Menu size={21} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close admin navigation"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />

          <aside
            id="admin-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute inset-y-0 start-0 flex w-64 max-w-[calc(100vw-2rem)] flex-col border-e border-[#e8e5dd] bg-white shadow-xl"
          >
            <div className="flex h-20 shrink-0 items-center justify-between gap-3 border-b border-[#e8e5dd] px-5">
              <AdminBrand />
              <button
                ref={closeRef}
                type="button"
                aria-label="Close admin navigation"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-500 transition hover:bg-[#f2f3ed] hover:text-[#344536]"
              >
                <X size={20} />
              </button>
            </div>

            <AdminNavigationLinks onNavigate={() => setOpen(false)} />

            <div className="shrink-0 border-t border-[#e8e5dd] p-5">
              <LogoutButton
                redirectTo="/admin/login"
                className="flex min-h-11 w-full items-center gap-2 text-sm text-gray-500 transition hover:text-[#344536]"
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
