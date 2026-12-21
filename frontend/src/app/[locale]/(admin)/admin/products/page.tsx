"use client";
import Link from "next/link";
import { Plus, Package, Search, } from "lucide-react";
import { useEffect, useState } from "react";
import {
  getAdminProducts,
  deleteAdminProduct,
  type Product,
} from "@/services/product.service";


export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "price_asc" | "price_desc">("newest");
  const [category, setCategory] = useState<
  "coffee" | "matcha" | "equipment" | ""
>("");

  useEffect(() => {
  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getAdminProducts({
        page: 1,
        limit: 10,
        sort,
        search: search.trim(),
        category: category || undefined,
      });

      setProducts(data.products);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load products"
      );
    } finally {
      setLoading(false);
    }
  };

  const timer = setTimeout(() => {
    fetchProducts();
  }, 400);

  return () => clearTimeout(timer);
}, [search, sort, category]);

const handleDeleteProduct = async (productId: string) => {
  const confirmed = window.confirm(
    "Are you sure you want to deactivate this product?"
  );

  if (!confirmed) return;

  try {
    await deleteAdminProduct(productId);

    setProducts((currentProducts) =>
      currentProducts.map((product) =>
        product._id === productId
          ? { ...product, isActive: false }
          : product
      )
    );
  } catch (err) {
    alert(
      err instanceof Error
        ? err.message
        : "Failed to deactivate product"
    );
  }
};

const stats = [
  {
    label: "Total Products",
    value: products.length,
    icon: Package,
  },
  {
    label: "Active Products",
    value: products.filter((product) => product.isActive).length,
    icon: Package,
  },
  {
    label: "Out of Stock",
    value: products.filter((product) => product.stock === 0).length,
    icon: Package,
  },
];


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

        <Link href="/admin/products/new" className="w-full sm:w-auto">
          <button className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#344536] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#263629]">
            <Plus size={18} />
            Add Product
          </button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => {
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
        <div className="flex flex-col justify-between gap-4 border-b border-[#e8e5dd] p-5 xl:flex-row xl:items-center">
          <div>
            <h3 className="font-semibold">All Products</h3>
            <p className="mt-1 text-sm text-gray-500">
              View and manage your product catalog.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-[#e8e5dd] px-3 py-2 sm:w-auto">
              <Search size={17} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-w-0 bg-transparent text-base outline-none sm:w-48 sm:text-sm"
              />
            </div>
<select
  value={category}
  onChange={(e) =>
    setCategory(
      e.target.value as "coffee" | "matcha" | "equipment" | ""
    )
  }
  className="w-full min-w-0 max-w-full rounded-xl border border-[#e8e5dd] bg-white px-4 py-2 text-base text-gray-600 outline-none sm:w-auto sm:text-sm"
>
  <option value="">All Categories</option>
  <option value="coffee">Coffee</option>
  <option value="matcha">Matcha</option>
  <option value="equipment">Equipment</option>
</select>

<select
  value={sort}
  onChange={(e) =>
    setSort(
      e.target.value as
        | "newest"
        | "oldest"
        | "price_asc"
        | "price_desc"
    )
  }
  className="w-full min-w-0 max-w-full rounded-xl border border-[#e8e5dd] bg-white px-4 py-2 text-base text-gray-600 outline-none sm:w-auto sm:text-sm"
>
  <option value="newest">Newest</option>
  <option value="oldest">Oldest</option>
  <option value="price_asc">Price: Low to High</option>
  <option value="price_desc">Price: High to Low</option>
</select>
          </div>
        </div>

        <div className="max-w-full overflow-x-auto">
  {loading ? (
    <div className="py-16 text-center text-gray-500">
      Loading products...
    </div>
  ) : error ? (
    <div className="py-16 text-center text-red-500">
      {error}
    </div>
  ) : products.length === 0 ? (
    <div className="py-16 text-center">
      <Package size={30} className="mx-auto text-gray-400" />
      <h3 className="mt-4 text-lg font-semibold">No products yet</h3>
      <p className="mt-2 text-sm text-gray-500">
        Start by adding your first product.
      </p>
    </div>
  ) : (

<table className="w-full min-w-[700px] text-start">
  <thead className="border-b border-[#e8e5dd] bg-[#fafaf8]">
    <tr className="text-sm text-gray-500">
      <th className="p-4">Product</th>
      <th className="p-4">Category</th>
      <th className="p-4">Price</th>
      <th className="p-4">Stock</th>
      <th className="p-4">Status</th>
      <th className="p-4">Actions</th>
    </tr>
  </thead>

  <tbody>
    {products.map((product) => (
      <tr
        key={product._id}
        className="border-b border-[#e8e5dd] text-sm last:border-0"
      >
        <td className="max-w-56 break-words p-4 font-medium">{product.name}</td>
        <td className="p-4 capitalize">{product.category}</td>
        <td className="p-4">
          {product.price.toLocaleString("en-EG")} EGP
        </td>
        <td className="p-4">{product.stock}</td>
        <td className="p-4">
          <span
            className={`rounded-full px-3 py-1 text-xs ${
              product.isActive
                ? "bg-green-100 text-green-700"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {product.isActive ? "Active" : "Inactive"}
          </span>
        </td>
<td className="p-4">
  <div className="flex items-center gap-2">
    <Link
      href={`/admin/products/${product._id}/edit`}
      className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-100"
    >
      Edit
    </Link>

    <button
      onClick={() => handleDeleteProduct(product._id)}
      disabled={!product.isActive}
      className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
    >
      Delete
    </button>
  </div>
</td>
      </tr>
    ))}
  </tbody>
</table>

  )}
</div>
      </div>
    </div>
  );
}
