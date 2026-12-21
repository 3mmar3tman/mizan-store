
import type { ReactNode } from "react";
import { Suspense } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  Store,
} from "lucide-react";
import AdminAuthGuard from "@/components/admin/AdminAuthGuard";
import AdminMobileNavigation from "@/components/admin/AdminMobileNavigation";
import LogoutButton from "@/components/auth/LogoutButton";

type AdminLayoutProps = {
  children: ReactNode;
};

const navigation = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <div className="min-h-screen bg-[#f8f7f4] text-[#25251f]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[#e8e5dd] bg-white lg:flex lg:flex-col">
        <div className="flex h-20 items-center gap-3 border-b border-[#e8e5dd] px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#344536] text-white">
            <Store size={21} />
          </div>
          <div>
            <p className="text-lg font-bold tracking-[0.15em]">MIZAN</p>
            <p className="text-xs text-gray-500">Admin Panel</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 px-4 py-6">
          <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Management
          </p>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-[#f2f3ed] hover:text-[#344536]"
              >
                <Icon size={19} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#e8e5dd] p-5">
          <LogoutButton
            redirectTo="/admin/login"
            className="flex min-h-11 w-full items-center gap-2 text-sm text-gray-500 transition hover:text-[#344536]"
          />
        </div>
      </aside>

      <main className="min-h-screen lg:pl-64">
        <header className="flex h-20 items-center justify-between gap-3 border-b border-[#e8e5dd] bg-white px-4 sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <AdminMobileNavigation />
            <div className="min-w-0">
              <p className="text-sm text-gray-500">MIZAN Store</p>
              <h1 className="text-lg font-semibold">Administration</h1>
            </div>
          </div>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#344536] text-sm font-semibold text-white">
            A
          </div>
        </header>

        <div className="p-6 lg:p-10">
          <Suspense
            fallback={
              <div className="flex min-h-[400px] items-center justify-center">
                Verifying admin access...
              </div>
            }
          >
            <AdminAuthGuard>{children}</AdminAuthGuard>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
