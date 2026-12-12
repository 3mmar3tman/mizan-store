const API_URL =
  typeof window !== "undefined"
    ? "/api"
    : process.env.BACKEND_API_URL;

const MAX_PRODUCT_IMAGES = 5;
const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;
const ALLOWED_PRODUCT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
const CLOUDINARY_UPLOAD_ORIGIN = "https://api.cloudinary.com/";
const CLOUDINARY_RESOURCE_ORIGIN = "https://res.cloudinary.com/";

type ApiErrorResponse = {
  message?: string;
  error?: {
    message?: string;
  };
  errors?: {
    field?: string;
    message?: string;
  }[];
};

function getApiErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === "object") {
    const errorData = data as ApiErrorResponse;

    if (
      typeof errorData.message === "string" &&
      errorData.message.trim().length > 0
    ) {
      return errorData.message;
    }

    if (
      typeof errorData.error?.message === "string" &&
      errorData.error.message.trim().length > 0
    ) {
      return errorData.error.message;
    }

    if (Array.isArray(errorData.errors)) {
      const messages = errorData.errors
        .map((error) => error?.message)
        .filter(
          (message): message is string =>
            typeof message === "string" && message.trim().length > 0
        );

      if (messages.length > 0) {
        return messages.join(", ");
      }
    }
  }

  return fallback;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export type ProductCategory = "coffee" | "matcha" | "equipment";

export type Product = {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: ProductCategory;
  images: string[];
  stock: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProductSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc";

export type ProductsParams = {
  page?: number;
  limit?: number;
  category?: ProductCategory;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sort?: ProductSort;
};

export type ProductsResponse = {
  success: boolean;
  results: number;
  pagination: {
    currentPage: number;
    limit: number;
    totalProducts: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  products: Product[];
};

export async function getProducts(
  params: ProductsParams = {}
): Promise<ProductsResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.set(key, String(value));
    }
  });

  const query = queryParams.toString();

  const response = await fetch(
    `${API_URL}/products${query ? `?${query}` : ""}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch products");
  }

  return data as ProductsResponse;
}

export async function getProductById(
  productId: string
): Promise<Product> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/products/${productId}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch product");
  }

  return data.product as Product;
}

export async function getAdminProductById(
  productId: string
): Promise<Product> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/products/admin/${productId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch product");
  }

  return data.product as Product;
}

export async function getAdminProducts(
  params: ProductsParams = {}
): Promise<ProductsResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const queryParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      queryParams.set(key, String(value));
    }
  });

  const query = queryParams.toString();

  const response = await fetch(
    `${API_URL}/products/admin/all${query ? `?${query}` : ""}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch admin products");
  }

  return data as ProductsResponse;
}

export async function deleteAdminProduct(
  productId: string
): Promise<{ success: boolean; message: string }> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/products/${productId}`, {
    method: "DELETE",
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete product");
  }

  return data;
}


export type ProductUploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  allowedFormats: string;
  maxFileSize: number;
  uploadUrl: string;
};

function assertUploadableImages(files: File[]): void {
  if (files.length === 0) {
    return;
  }

  if (files.length > MAX_PRODUCT_IMAGES) {
    throw new Error(
      `You can upload up to ${MAX_PRODUCT_IMAGES} images.`
    );
  }

  if (
    files.some(
      (file) => !ALLOWED_PRODUCT_IMAGE_TYPES.includes(file.type)
    )
  ) {
    throw new Error("Only JPG, PNG, and WEBP images are allowed.");
  }

  if (files.some((file) => file.size > MAX_PRODUCT_IMAGE_SIZE)) {
    throw new Error("Each image must be 5 MB or smaller.");
  }
}

function isProductUploadSignature(
  value: unknown
): value is ProductUploadSignature {
  if (!value || typeof value !== "object") {
    return false;
  }

  const signature = value as Partial<ProductUploadSignature>;

  return (
    typeof signature.cloudName === "string" &&
    signature.cloudName.length > 0 &&
    typeof signature.apiKey === "string" &&
    signature.apiKey.length > 0 &&
    typeof signature.timestamp === "number" &&
    Number.isFinite(signature.timestamp) &&
    typeof signature.signature === "string" &&
    signature.signature.length > 0 &&
    signature.folder === "mizan/products" &&
    typeof signature.allowedFormats === "string" &&
    typeof signature.maxFileSize === "number" &&
    Number.isFinite(signature.maxFileSize) &&
    typeof signature.uploadUrl === "string" &&
    signature.uploadUrl.startsWith(CLOUDINARY_UPLOAD_ORIGIN)
  );
}

export async function getProductUploadSignature(): Promise<ProductUploadSignature> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/products/admin/upload-signature`,
    {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to prepare image upload")
    );
  }

  if (!isProductUploadSignature(data)) {
    throw new Error("Invalid image upload signature response");
  }

  return data;
}

/**
 * Upload images directly from the browser to Cloudinary using a short-lived,
 * admin-only signature. The API secret never reaches the browser.
 */
export async function uploadProductImages(
  files: File[]
): Promise<string[]> {
  assertUploadableImages(files);

  if (files.length === 0) {
    return [];
  }

  const signature = await getProductUploadSignature();
  const urls: string[] = [];

  for (const file of files) {
    const body = new FormData();

    body.append("file", file);
    body.append("api_key", signature.apiKey);
    body.append("timestamp", String(signature.timestamp));
    body.append("signature", signature.signature);
    body.append("folder", signature.folder);
    body.append("allowed_formats", signature.allowedFormats);
    body.append("max_file_size", String(signature.maxFileSize));

    let response: Response;

    try {
      response = await fetch(signature.uploadUrl, {
        method: "POST",
        body,
      });
    } catch {
      throw new Error("Unable to reach the image service");
    }

    const data = await readJson(response);

    if (!response.ok) {
      throw new Error(
        getApiErrorMessage(data, "Failed to upload image")
      );
    }

    const secureUrl =
      data && typeof data === "object"
        ? (data as { secure_url?: unknown }).secure_url
        : undefined;

    if (
      typeof secureUrl !== "string" ||
      !secureUrl.startsWith(CLOUDINARY_RESOURCE_ORIGIN)
    ) {
      throw new Error("The image service returned an invalid URL");
    }

    urls.push(secureUrl);
  }

  return urls;
}

export async function createAdminProduct(
  formData: FormData
): Promise<{ success: boolean; message: string; product: Product }> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/products`, {
    method: "POST",
    credentials: "include",
    body: formData,
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to create product")
    );
  }

  return data;
}

export async function updateAdminProduct(
  productId: string,
  formData: FormData
): Promise<{ success: boolean; message: string; product: Product }> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/products/${productId}`, {
    method: "PATCH",
    credentials: "include",
    body: formData,
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to update product")
    );
  }

  return data;
}
