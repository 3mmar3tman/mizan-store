
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Loader2 } from "lucide-react";

import {
  getProductById,
  updateAdminProduct,
  type Product,
  type ProductCategory,
} from "@/services/product.service";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<ProductCategory>("coffee");
  const [stock, setStock] = useState("");
  const [images, setImages] = useState<File[]>([]);

  useEffect(() => {
  const fetchProduct = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getProductById(productId);

      setProduct(data);
      setName(data.name);
      setDescription(data.description);
      setPrice(String(data.price));
      setCategory(data.category);
      setStock(String(data.stock));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load product"
      );
    } finally {
      setLoading(false);
    }
  };

  if (productId) {
    fetchProduct();
  }
}, [productId]);


const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  try {
    setSaving(true);
    setError("");

    const formData = new FormData();

    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("price", price);
    formData.append("category", category);
    formData.append("stock", stock);

    images.forEach((image) => {
      formData.append("images", image);
    });

    await updateAdminProduct(productId, formData);

    router.push("/admin/products");
    router.refresh();
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Failed to update product"
    );
  } finally {
    setSaving(false);
  }
};

if (loading) {
  return (
    <div className="flex min-h-[400px] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-[#8b6b3d]" />
    </div>
  );
}

if (error && !product) {
  return (
    <div className="space-y-4 p-6">
      <p className="text-sm text-red-600">{error}</p>

      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-sm text-[#8b6b3d] hover:underline"
      >
        <ArrowLeft size={16} />
        Back to Products
      </Link>
    </div>
  );
}

if (!product) return null;


return (
  <div className="mx-auto max-w-4xl space-y-8 p-6">
    {/* Header */}
    <div className="flex items-center justify-between">
      <div>
        <Link
          href="/admin/products"
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#8b6b3d]"
        >
          <ArrowLeft size={16} />
          Back to Products
        </Link>

        <h1 className="text-2xl font-bold text-gray-900">
          Edit Product
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Update product information
        </p>
      </div>
    </div>

    {/* Form */}
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-[#e8e5dd] bg-white p-6"
    >
      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
{/* Product Name */}
<div className="space-y-2">
  <label
    htmlFor="name"
    className="text-sm font-medium text-gray-700"
  >
    Product Name
  </label>

  <input
    id="name"
    type="text"
    value={name}
    onChange={(e) => setName(e.target.value)}
    required
    minLength={2}
    maxLength={120}
    className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-sm outline-none transition focus:border-[#8b6b3d]"
    placeholder="Enter product name"
  />
</div>
{/* Description */}
<div className="space-y-2">
  <label
    htmlFor="description"
    className="text-sm font-medium text-gray-700"
  >
    Description
  </label>

  <textarea
    id="description"
    value={description}
    onChange={(e) => setDescription(e.target.value)}
    required
    minLength={10}
    rows={5}
    className="w-full resize-y rounded-xl border border-[#e8e5dd] px-4 py-3 text-sm outline-none transition focus:border-[#8b6b3d]"
    placeholder="Enter product description"
  />
</div>
{/* Price */}
<div className="space-y-2">
  <label
    htmlFor="price"
    className="text-sm font-medium text-gray-700"
  >
    Price (EGP)
  </label>

  <input
    id="price"
    type="number"
    value={price}
    onChange={(e) => setPrice(e.target.value)}
    required
    min="0.01"
    step="0.01"
    className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-sm outline-none transition focus:border-[#8b6b3d]"
    placeholder="Enter product price"
  />
</div>
{/* Category */}
<div className="space-y-2">
  <label
    htmlFor="category"
    className="text-sm font-medium text-gray-700"
  >
    Category
  </label>

  <select
    id="category"
    value={category}
    onChange={(e) =>
      setCategory(e.target.value as ProductCategory)
    }
    required
    className="w-full rounded-xl border border-[#e8e5dd] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#8b6b3d]"
  >
    <option value="coffee">Coffee</option>
    <option value="matcha">Matcha</option>
    <option value="equipment">Equipment</option>
  </select>
</div>
{/* Stock */}
<div className="space-y-2">
  <label
    htmlFor="stock"
    className="text-sm font-medium text-gray-700"
  >
    Stock Quantity
  </label>

  <input
    id="stock"
    type="number"
    value={stock}
    onChange={(e) => setStock(e.target.value)}
    required
    min="0"
    step="1"
    className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-sm outline-none transition focus:border-[#8b6b3d]"
    placeholder="Enter stock quantity"
  />
</div>
{/* Current Images */}
<div className="space-y-3">
  <label className="text-sm font-medium text-gray-700">
    Current Product Images
  </label>

  <div className="flex flex-wrap gap-4">
    {product.images.map((image, index) => (
      <img
        key={`${image}-${index}`}
        src={image}
        alt={`${product.name} ${index + 1}`}
        className="h-24 w-24 rounded-xl border border-[#e8e5dd] object-cover"
      />
    ))}
  </div>
</div>

{/* Upload New Images */}
<div className="space-y-2">
  <label
    htmlFor="images"
    className="text-sm font-medium text-gray-700"
  >
    Add New Images
  </label>

  <input
    id="images"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    multiple
    onChange={(e) =>
      setImages(Array.from(e.target.files || []).slice(0, 5))
    }
    className="w-full rounded-xl border border-[#e8e5dd] p-3 text-sm"
  />

  <p className="text-xs text-gray-500">
    JPG, PNG, WEBP. Maximum 5 new images, 5MB each.
  </p>
</div>
{/* Submit Button */}
<div className="flex justify-end gap-3 border-t border-[#e8e5dd] pt-6">
  <Link
    href="/admin/products"
    className="rounded-xl border border-[#e8e5dd] px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
  >
    Cancel
  </Link>

  <button
    type="submit"
    disabled={saving}
    className="inline-flex items-center gap-2 rounded-xl bg-[#8b6b3d] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#72562f] disabled:cursor-not-allowed disabled:opacity-60"
  >
    {saving ? (
      <>
        <Loader2 size={16} className="animate-spin" />
        Saving...
      </>
    ) : (
      <>
        <Save size={16} />
        Save Changes
      </>
    )}
  </button>
</div>
    </form>
  </div>
);

}
