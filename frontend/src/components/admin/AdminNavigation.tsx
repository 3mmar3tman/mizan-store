import Link from "next/link";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Settings,
  Store,
} from "lucide-react";

const navigation = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminBrand() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#344536] text-white">
        <Store size={21} />
      </div>
      <div>
        <p className="text-lg font-bold tracking-[0.15em]">MIZAN</p>
        <p className="text-xs text-gray-500">Admin Panel</p>
      </div>
    </div>
  );
}

export function AdminNavigationLinks({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-6">
      <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
        Management
      </p>

      {navigation.map((item) => {
        const Icon = item.icon;

        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={onNavigate}
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-gray-600 transition hover:bg-[#f2f3ed] hover:text-[#344536]"
          >
            <Icon size={19} className="shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}
