
const API_URL = process.env.NEXT_PUBLIC_API_URL;

type ApiErrorResponse = {
  message?: string;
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
