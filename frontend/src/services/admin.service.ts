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

export type DashboardStats = {
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
};

export type DashboardOrder = {
  _id: string;
  user: {
    _id: string;
    name: string;
    email: string;
  } | null;
  total: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
};

export type DashboardResponse = {
  success: boolean;
  stats: DashboardStats;
  weeklyRevenue: {
    _id: string;
    revenue: number;
    orders: number;
  }[];
  recentOrders: DashboardOrder[];
};
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

// Statuses that can be applied through the generic status endpoint.
export type ForwardOrderStatus =
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered";

export type OrderItem = {
  product: string;
  name: string;
  price: number;
  quantity: number;
};

export type OrderShippingAddress = {
  fullName: string;
  phone: string;
  city: string;
  street: string;
};

export type OrderCustomer = {
  _id: string;
  name: string;
  email: string;
} | null;

export type Order = {
  _id: string;
  user: OrderCustomer;
  items: OrderItem[];
  shippingAddress: OrderShippingAddress;
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type OrdersParams = {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  search?: string;
};

export type OrdersResponse = {
  success: boolean;
  results: number;
  pagination: {
    currentPage: number;
    limit: number;
    totalOrders: number;
    totalPages: number;
  };
  orders: Order[];
};

export type Customer = {
  _id: string;
  name: string;
  email: string;
  isVerified: boolean;
  profilePicture: string | null;
  createdAt: string;
  ordersCount: number;
  deliveredOrders: number;
  totalSpent: number;
  lastOrderAt: string | null;
};

export type CustomersParams = {
  page?: number;
  limit?: number;
  search?: string;
};

export type CustomersResponse = {
  success: boolean;
  results: number;
  pagination: {
    currentPage: number;
    limit: number;
    totalCustomers: number;
    totalPages: number;
  };
  customers: Customer[];
};

export type CustomerOrder = {
  _id: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
};

export type CustomerDetailsResponse = {
  success: boolean;
  customer: Customer;
  orders: CustomerOrder[];
};

export const getDashboardStats = async (): Promise<DashboardResponse> => {
  const response = await fetch(`${API_URL}/dashboard`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to fetch dashboard data");
  }

  return data;
};

export async function getAdminOrders(
  params: OrdersParams = {}
): Promise<OrdersResponse> {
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
    `${API_URL}/orders${query ? `?${query}` : ""}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to fetch orders")
    );
  }

  return data as OrdersResponse;
}

export async function getAdminOrderById(
  orderId: string
): Promise<Order> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(`${API_URL}/orders/${orderId}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to fetch order")
    );
  }

  return data.order as Order;
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: ForwardOrderStatus
): Promise<Order> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/orders/${orderId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ status }),
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to update order status")
    );
  }

  return data.order as Order;
}

export async function getAdminCustomers(
  params: CustomersParams = {}
): Promise<CustomersResponse> {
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
    `${API_URL}/customers${query ? `?${query}` : ""}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to fetch customers")
    );
  }

  return data as CustomersResponse;
}

export async function getAdminCustomerById(
  customerId: string
): Promise<CustomerDetailsResponse> {
  if (!API_URL) {
    throw new Error("API URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/customers/${customerId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(data, "Failed to fetch customer")
    );
  }

  return data as CustomerDetailsResponse;
}
