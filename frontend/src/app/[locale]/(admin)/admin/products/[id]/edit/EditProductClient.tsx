"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";

import ProductForm from "@/components/admin/ProductForm";
import {
  getAdminProductById,
  updateAdminProduct,
  type Product,
} from "@/services/product.service";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminProductById(productId);

        setProduct(data);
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

  const handleSubmit = async (formData: FormData) => {
    try {
      setSaving(true);
      setError("");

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
          <ArrowLeft size={16} className="rtl:rotate-180" />
          Back to Products
        </Link>
      </div>
    );
  }

  if (!product) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin/products"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#8b6b3d]"
          >
            <ArrowLeft size={16} className="rtl:rotate-180" />
            Back to Products
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-900">
              Edit Product
            </h1>

            <span
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                product.isActive
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {product.isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <p className="mt-1 text-sm text-gray-500">
            {product.isActive
              ? "Update product information"
              : "This product is inactive and hidden from the public storefront."}
          </p>
        </div>
      </div>

      <ProductForm
        key={product._id}
        mode="edit"
        initialValues={{
          name: product.name,
          description: product.description,
          price: String(product.price),
          category: product.category,
          stock: String(product.stock),
          isActive: product.isActive,
        }}
        existingImages={product.images}
        submitLabel="Save Changes"
        saving={saving}
        error={error}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
