"use client";

import {
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Loader2, Save } from "lucide-react";

import type { ProductCategory } from "@/services/product.service";
import { uploadProductImages } from "@/services/product.service";

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

function getCombinedImageLimitMessage(existingCount: number): string {
  const remainingSlots = Math.max(MAX_IMAGES - existingCount, 0);

  if (remainingSlots === 0) {
    return `This product already has ${existingCount} image${
      existingCount === 1 ? "" : "s"
    }, which is the maximum of ${MAX_IMAGES}. No additional images can be added.`;
  }

  return `This product can have up to ${MAX_IMAGES} images. It already has ${existingCount}, so you can add up to ${remainingSlots} more.`;
}

export type ProductFormValues = {
  name: string;
  description: string;
  price: string;
  category: ProductCategory;
  stock: string;
  isActive: boolean;
};

type ProductFormProps = {
  mode: "create" | "edit";
  initialValues?: Partial<ProductFormValues>;
  existingImages?: string[];
  submitLabel: string;
  saving: boolean;
  error?: string;
  onSubmit: (formData: FormData) => Promise<void>;
};

export default function ProductForm({
  mode,
  initialValues,
  existingImages = [],
  submitLabel,
  saving,
  error,
  onSubmit,
}: ProductFormProps) {
  const [name, setName] = useState(initialValues?.name ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [price, setPrice] = useState(initialValues?.price ?? "");
  const [category, setCategory] = useState<ProductCategory>(
    initialValues?.category ?? "coffee"
  );
  const [stock, setStock] = useState(initialValues?.stock ?? "0");
  const [isActive, setIsActive] = useState(
    initialValues?.isActive ?? true
  );
  const [images, setImages] = useState<File[]>([]);
  const [validationError, setValidationError] = useState("");
  const [uploading, setUploading] = useState(false);

  const busy = saving || uploading;

  const handleImagesChange = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const selectedFiles = Array.from(event.target.files ?? []);

    setValidationError("");

    const totalImageCount =
      mode === "edit"
        ? existingImages.length + selectedFiles.length
        : selectedFiles.length;

    if (totalImageCount > MAX_IMAGES) {
      setValidationError(
        mode === "edit"
          ? getCombinedImageLimitMessage(existingImages.length)
          : `You can upload up to ${MAX_IMAGES} images.`
      );
      event.target.value = "";
      setImages([]);
      return;
    }

    const invalidType = selectedFiles.find(
      (file) => !ALLOWED_IMAGE_TYPES.includes(file.type)
    );

    if (invalidType) {
      setValidationError("Only JPG, PNG, and WEBP images are allowed.");
      event.target.value = "";
      setImages([]);
      return;
    }

    const oversizedFile = selectedFiles.find(
      (file) => file.size > MAX_IMAGE_SIZE
    );

    if (oversizedFile) {
      setValidationError("Each image must be 5 MB or smaller.");
      event.target.value = "";
      setImages([]);
      return;
    }

    setImages(selectedFiles);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (busy) {
      return;
    }

    setValidationError("");

    const totalImageCount =
      mode === "edit"
        ? existingImages.length + images.length
        : images.length;

    if (totalImageCount > MAX_IMAGES) {
      setValidationError(
        mode === "edit"
          ? getCombinedImageLimitMessage(existingImages.length)
          : `You can upload up to ${MAX_IMAGES} images.`
      );
      return;
    }

    const invalidType = images.find(
      (file) => !ALLOWED_IMAGE_TYPES.includes(file.type)
    );

    if (invalidType) {
      setValidationError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }

    const oversizedFile = images.find(
      (file) => file.size > MAX_IMAGE_SIZE
    );

    if (oversizedFile) {
      setValidationError("Each image must be 5 MB or smaller.");
      return;
    }

    const parsedPrice = Number(price);

    if (
      !price.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0
    ) {
      setValidationError("Price must be a number greater than 0.");
      return;
    }

    const parsedStock = Number(stock);

    if (
      !stock.trim() ||
      !Number.isFinite(parsedStock) ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0
    ) {
      setValidationError(
        "Stock must be a whole number of 0 or more."
      );
      return;
    }

    const formData = new FormData();

    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("price", price);
    formData.append("category", category);
    formData.append("stock", stock);

    if (mode === "edit") {
      formData.append("isActive", isActive ? "true" : "false");
    }

    let uploadedUrls: string[] = [];

    setUploading(true);

    try {
      uploadedUrls = await uploadProductImages(images);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Failed to upload images"
      );
      return;
    } finally {
      setUploading(false);
    }

    uploadedUrls.forEach((url) => {
      formData.append("images", url);
    });

    await onSubmit(formData);
  };

  const displayedError = validationError || error;

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6"
    >
      {displayedError && (
        <p
          role="alert"
          className="break-words rounded-lg bg-red-50 p-3 text-sm text-red-600"
        >
          {displayedError}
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
          onChange={(event) => setName(event.target.value)}
          required
          minLength={2}
          maxLength={120}
          className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-base outline-none sm:text-sm transition focus:border-[#8b6b3d]"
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
          onChange={(event) => setDescription(event.target.value)}
          required
          minLength={10}
          rows={5}
          className="w-full resize-y rounded-xl border border-[#e8e5dd] px-4 py-3 text-base outline-none sm:text-sm transition focus:border-[#8b6b3d]"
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
          onChange={(event) => setPrice(event.target.value)}
          required
          min="0.01"
          step="0.01"
          className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-base outline-none sm:text-sm transition focus:border-[#8b6b3d]"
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
          onChange={(event) =>
            setCategory(event.target.value as ProductCategory)
          }
          required
          className="w-full rounded-xl border border-[#e8e5dd] bg-white px-4 py-3 text-base outline-none sm:text-sm transition focus:border-[#8b6b3d]"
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
          onChange={(event) => setStock(event.target.value)}
          required
          min="0"
          step="1"
          className="w-full rounded-xl border border-[#e8e5dd] px-4 py-3 text-base outline-none sm:text-sm transition focus:border-[#8b6b3d]"
          placeholder="Enter stock quantity"
        />
      </div>

      {/* Status (Edit only) */}
      {mode === "edit" && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-gray-700">
            Status
          </legend>

          <p className="text-xs text-gray-500">
            Inactive products are hidden from the public storefront.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                isActive
                  ? "border-[#8b6b3d] bg-[#f8f7f4]"
                  : "border-[#e8e5dd]"
              }`}
            >
              <input
                type="radio"
                name="isActive"
                value="true"
                checked={isActive}
                onChange={() => setIsActive(true)}
                disabled={busy}
                className="mt-1 accent-[#8b6b3d]"
              />

              <span>
                <span className="block text-sm font-medium text-gray-900">
                  Active
                </span>
                <span className="block text-xs text-gray-500">
                  Visible in the public storefront.
                </span>
              </span>
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                !isActive
                  ? "border-[#8b6b3d] bg-[#f8f7f4]"
                  : "border-[#e8e5dd]"
              }`}
            >
              <input
                type="radio"
                name="isActive"
                value="false"
                checked={!isActive}
                onChange={() => setIsActive(false)}
                disabled={busy}
                className="mt-1 accent-[#8b6b3d]"
              />

              <span>
                <span className="block text-sm font-medium text-gray-900">
                  Inactive
                </span>
                <span className="block text-xs text-gray-500">
                  Hidden from listings and product pages.
                </span>
              </span>
            </label>
          </div>
        </fieldset>
      )}

      {/* Current Images (Edit only) */}
      {mode === "edit" && (
        <div className="space-y-3">
          <label className="text-sm font-medium text-gray-700">
            Current Product Images
          </label>

          {existingImages.length > 0 ? (
            <div className="flex flex-wrap gap-4">
              {existingImages.map((image, index) => (
                <img
                  key={`${image}-${index}`}
                  src={image}
                  alt={`${name.trim() || "Product"} ${index + 1}`}
                  className="h-24 w-24 rounded-xl border border-[#e8e5dd] object-cover"
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              No images uploaded yet.
            </p>
          )}
        </div>
      )}

      {/* Images */}
      <div className="space-y-2">
        <label
          htmlFor="images"
          className="text-sm font-medium text-gray-700"
        >
          {mode === "edit" ? "Add New Images" : "Product Images"}
        </label>

        <input
          id="images"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy}
          onChange={handleImagesChange}
          className="w-full min-w-0 max-w-full rounded-xl border border-[#e8e5dd] p-3 text-sm"
        />

        <p className="text-xs text-gray-500">
          JPG, PNG, WEBP. Maximum 5 images, 5MB each.
        </p>

        {images.length > 0 && (
          <p className="text-xs text-gray-500">
            {images.length} image{images.length === 1 ? "" : "s"} selected.
          </p>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-[#e8e5dd] pt-6 sm:flex-row sm:justify-end">
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#e8e5dd] px-5 py-3 text-center text-sm font-medium text-gray-600 transition hover:bg-gray-50 sm:w-auto"
        >
          Cancel
        </Link>

        <button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#8b6b3d] px-6 py-3 text-center text-sm font-medium text-white transition hover:bg-[#72562f] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {uploading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Uploading images...
            </>
          ) : saving ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={16} />
              {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
