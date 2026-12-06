const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
export const getDashboardStats = async (): Promise<DashboardResponse> => {
  const response = await fetch(`${API_URL}/api/dashboard`, {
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