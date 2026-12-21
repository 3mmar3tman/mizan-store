"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import ProductForm from "@/components/admin/ProductForm";
import { createAdminProduct } from "@/services/product.service";

export default function NewProductClient() {
  const router = useRouter();

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (formData: FormData) => {
    try {
      setSaving(true);
      setError("");

      await createAdminProduct(formData);

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create product"
      );
    } finally {
      setSaving(false);
    }
  };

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

          <h1 className="text-2xl font-bold text-gray-900">
            Add Product
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create a new product for your store
          </p>
        </div>
      </div>

      <ProductForm
        mode="create"
        submitLabel="Create Product"
        saving={saving}
        error={error}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
