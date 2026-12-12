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

export type CheckoutPayload = {
  fullName: string;
  phone: string;
  city: string;
  street: string;
};

export type CheckoutOrderItem = {
  product: string;
  name: string;
  price: number;
  quantity: number;
};

export type CheckoutOrder = {
  _id: string;
  items: CheckoutOrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
};

export type CheckoutResponse = {
  success: boolean;
  message: string;
  order: CheckoutOrder;
};

export async function placeOrder(
  payload: CheckoutPayload
): Promise<CheckoutResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/orders/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    cache: "no-store",
    body: JSON.stringify(payload),
  });

  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Please sign in to place your order.");
    }

    throw new Error(
      getApiErrorMessage(data, "Failed to place order")
    );
  }

  return data as CheckoutResponse;
}
