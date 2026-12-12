const API_URL =
  typeof window !== "undefined"
    ? "/api"
    : process.env.BACKEND_API_URL;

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

// Thrown when the cart endpoints reject the request because there is no
// logged-in user. The UI treats this as a guest, not as a failure.
export class CartAuthError extends Error {
  constructor(message = "Please sign in to use your cart.") {
    super(message);
    this.name = "CartAuthError";
  }
}

export type CartItemProduct = {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category?: string;
  images?: string[];
  stock?: number;
  isActive?: boolean;
};

export type CartItem = {
  product: CartItemProduct | null;
  quantity: number;
};

export type Cart = {
  _id?: string;
  user?: string;
  items: CartItem[];
  createdAt?: string;
  updatedAt?: string;
};

export type CartResponse = {
  success: boolean;
  totalItems?: number;
  subtotal?: number;
  cart: Cart;
};

export type CartMutationResponse = {
  success: boolean;
  message: string;
  cart: Cart;
};

async function cartRequest<T>(
  path: string,
  options: RequestInit = {},
  fallbackError = "Cart request failed"
): Promise<T> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    cache: "no-store",
  });

  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new CartAuthError();
    }

    throw new Error(getApiErrorMessage(data, fallbackError));
  }

  return data as T;
}

export async function getCart(): Promise<CartResponse> {
  return cartRequest<CartResponse>(
    "/cart",
    { method: "GET" },
    "Failed to fetch cart"
  );
}

export async function addToCart(
  productId: string,
  quantity = 1
): Promise<CartMutationResponse> {
  return cartRequest<CartMutationResponse>(
    "/cart",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId, quantity }),
    },
    "Failed to add product to cart"
  );
}

export async function updateCartItem(
  productId: string,
  quantity: number
): Promise<CartMutationResponse> {
  return cartRequest<CartMutationResponse>(
    "/cart/update",
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId, quantity }),
    },
    "Failed to update cart item"
  );
}

export async function removeFromCart(
  productId: string
): Promise<CartMutationResponse> {
  return cartRequest<CartMutationResponse>(
    "/cart/remove",
    {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId }),
    },
    "Failed to remove product from cart"
  );
}

export async function clearCart(): Promise<CartMutationResponse> {
  return cartRequest<CartMutationResponse>(
    "/cart/clear",
    { method: "DELETE" },
    "Failed to clear cart"
  );
}
