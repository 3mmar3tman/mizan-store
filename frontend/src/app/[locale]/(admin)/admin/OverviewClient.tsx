
"use client";

import { useEffect, useState } from "react";
import {
  Package,
  ShoppingBag,
  Clock,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import {
  getDashboardStats,
  type DashboardResponse,
} from "@/services/admin.service";

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-EG", {
    dateStyle: "medium",
  }).format(new Date(date));

const statusStyles: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-blue-50 text-blue-700",
  shipped: "bg-purple-50 text-purple-700",
  delivered: "bg-green-50 text-green-700",
  cancelled: "bg-red-50 text-red-700",
};


export default function AdminOverviewPage() {
  const [dashboard, setDashboard] =
    useState<DashboardResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getDashboardStats();

        if (active) {
          setDashboard(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load dashboard data"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (loading) {
    return (
      <div className="flex min-h-100 items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-[#344536]" size={32} />
          <p className="mt-3 text-sm text-gray-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error || !dashboard) {
    return (
      <div className="rounded-2xl border border-red-100 bg-white p-8 text-center">
        <p className="font-medium text-red-600">
          {error || "Unable to load dashboard"}
        </p>

        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="mt-5 rounded-xl bg-[#344536] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#28372a]"
        >
          Try Again
        </button>
      </div>
    );
  }

  const { stats, weeklyRevenue, recentOrders } = dashboard;

  const chartData = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - (6 - index));

    const key = date.toISOString().slice(0, 10);

    const revenue = weeklyRevenue.find(
      (item) => item._id === key
    );

    return {
      date,
      label: new Intl.DateTimeFormat("en", {
        weekday: "short",
        timeZone: "UTC",
      }).format(date),
      revenue: revenue?.revenue ?? 0,
    };
  });

  const maxRevenue = Math.max(
    ...chartData.map((item) => item.revenue),
    1
  );

  const statCards = [
    {
      title: "Total Products",
      value: stats.totalProducts,
      icon: Package,
      description: `${stats.lowStockProducts} low stock`,
    },
    {
      title: "Total Orders",
      value: stats.totalOrders,
      icon: ShoppingBag,
      description: `${stats.deliveredOrders} delivered`,
    },
    {
      title: "Pending Orders",
      value: stats.pendingOrders,
      icon: Clock,
      description: `${stats.cancelledOrders} cancelled`,
    },
    {
      title: "Total Revenue",
      value: formatCurrency(stats.totalRevenue),
      icon: TrendingUp,
      description: "From delivered orders",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#25251f]">
            Overview
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome to your MIZAN store dashboard.
          </p>
        </div>

        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          className="flex items-center gap-2 rounded-xl border border-[#e8e5dd] bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-[#f2f3ed]"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.title}
              className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f2f3ed] text-[#344536]">
                  <Icon size={20} />
                </div>
              </div>

              <h2 className="mt-4 break-words text-2xl font-bold text-[#25251f]">
                {card.value}
              </h2>

              <p className="mt-2 text-xs text-gray-500">
                {card.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Stock Alerts */}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex items-center gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600">
            <AlertTriangle size={22} />
          </div>

          <div>
            <p className="text-sm text-amber-700">
              Low Stock Products
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-800">
              {stats.lowStockProducts}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-red-100 bg-red-50 p-5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
            <Package size={22} />
          </div>

          <div>
            <p className="text-sm text-red-700">
              Out of Stock Products
            </p>
            <p className="mt-1 text-2xl font-bold text-red-800">
              {stats.outOfStockProducts}
            </p>
          </div>
        </div>
      </div>

      {/* Weekly Revenue */}
      <section className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6">
        <div className="mb-8">
          <h2 className="text-lg font-bold text-[#25251f]">
            Weekly Revenue
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Revenue from delivered orders over the last 7 days.
          </p>
        </div>

        <div className="max-w-full overflow-x-auto">
          <div className="flex h-56 min-w-[560px] items-end justify-between gap-3">
            {chartData.map((item) => (
              <div
                key={item.label}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-3"
              >
                <span
                  title={formatCurrency(item.revenue)}
                  className="w-full truncate text-center text-xs text-gray-500"
                >
                  {item.revenue > 0
                    ? formatCurrency(item.revenue)
                    : "—"}
                </span>

                <div className="flex h-36 w-full items-end justify-center">
                  <div
                    title={formatCurrency(item.revenue)}
                    className="w-full max-w-12 rounded-t-lg bg-[#344536] transition-all"
                    style={{
                      height: `${Math.max(
                        (item.revenue / maxRevenue) * 100,
                        item.revenue > 0 ? 5 : 0
                      )}%`,
                    }}
                  />
                </div>

                <span className="text-xs font-medium text-gray-500">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Orders */}
      <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="border-b border-[#e8e5dd] p-6">
          <h2 className="text-lg font-bold text-[#25251f]">
            Recent Orders
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            The latest 5 orders placed in your store.
          </p>
        </div>

        {recentOrders.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No orders found.
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[650px] text-start">
              <thead className="bg-[#faf9f6] text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-6 py-4 font-semibold">Order</th>
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Total</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#f0eee8]">
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="px-6 py-4 text-sm font-semibold text-[#344536]">
                      #{order._id.slice(-7).toUpperCase()}
                    </td>

                    <td className="px-6 py-4">
                      <p className="break-words text-sm font-medium text-[#25251f]">
                        {order.user?.name ?? "Unknown customer"}
                      </p>
                      <p className="break-all text-xs text-gray-500" dir="ltr">
                        {order.user?.email ?? "—"}
                      </p>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-500">
                      {formatDate(order.createdAt)}
                    </td>

                    <td className="px-6 py-4 text-sm font-semibold text-[#25251f]">
                      {formatCurrency(order.total)}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          statusStyles[order.status] ??
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
