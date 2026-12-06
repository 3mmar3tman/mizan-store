
import Link from "next/link";
import { Plus, Package, Search, ArrowUpDown } from "lucide-react";

export default function AdminProductsPage() {
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-500">Management / Products</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">
            Products
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Manage your store products, prices, and inventory.
          </p>
        </div>

        <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#344536] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#263629]">
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          { label: "Total Products", value: "0", icon: Package },
          { label: "Active Products", value: "0", icon: Package },
          { label: "Out of Stock", value: "0", icon: Package },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[#e8e5dd] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{stat.label}</p>
                <Icon size={20} className="text-[#71816d]" />
              </div>
              <p className="mt-4 text-3xl font-semibold">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Products Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e8e5dd] p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold">All Products</h3>
            <p className="mt-1 text-sm text-gray-500">
              View and manage your product catalog.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="flex items-center gap-2 rounded-xl border border-[#e8e5dd] px-3 py-2">
              <Search size={17} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                className="w-full bg-transparent text-sm outline-none sm:w-48"
              />
            </div>

            <button className="flex items-center justify-center gap-2 rounded-xl border border-[#e8e5dd] px-4 py-2 text-sm text-gray-600">
              <ArrowUpDown size={16} />
              Sort
            </button>
          </div>
        </div>

        <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f2f3ed] text-[#71816d]">
            <Package size={30} />
          </div>

          <h3 className="mt-5 text-lg font-semibold">No products yet</h3>

          <p className="mt-2 max-w-sm text-sm leading-6 text-gray-500">
            Your products will appear here. Start by adding your first product
            to the MIZAN store.
          </p>
        </div>
      </div>
    </div>
  );
}
