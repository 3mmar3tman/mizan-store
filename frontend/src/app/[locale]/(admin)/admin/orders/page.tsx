"use client";

import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  getAdminOrders,
  type Order,
  type OrderStatus,
} from "@/services/admin.service";
import {
  ORDER_STATUS_OPTIONS,
  ORDER_STATUS_STYLES,
  formatOrderCurrency,
  formatOrderDate,
  formatOrderStatus,
} from "@/lib/order";

const PAGE_LIMIT = 10;

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [status, setStatus] = useState<OrderStatus | "">("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const trimmedSearch = search.trim();
  const searchIsInvalid =
    trimmedSearch.length > 0 &&
    !/^[0-9a-fA-F]{24}$/.test(trimmedSearch);
  const displayedTotal = searchIsInvalid ? 0 : totalOrders;

  useEffect(() => {
    const trimmed = search.trim();

    if (trimmed && !/^[0-9a-fA-F]{24}$/.test(trimmed)) {
      return;
    }

    let active = true;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getAdminOrders({
          page,
          limit: PAGE_LIMIT,
          status: status || undefined,
          search: trimmed || undefined,
        });

        if (!active) return;

        setOrders(data.orders);
        setTotalOrders(data.pagination.totalOrders);
        setTotalPages(data.pagination.totalPages);
      } catch (err) {
        if (!active) return;

        setOrders([]);
        setError(
          err instanceof Error ? err.message : "Failed to load orders"
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, status, search]);

  const handleStatusChange = (value: string) => {
    setStatus(value as OrderStatus | "");
    setPage(1);
    setLoading(true);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    setLoading(true);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <p className="text-sm text-gray-500">Management / Orders</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          Orders
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          Review customer orders and move them through fulfillment.
        </p>
      </div>

      {/* Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e8e5dd] p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold">All Orders</h3>
            <p className="mt-1 text-sm text-gray-500">
              {displayedTotal} order
              {displayedTotal === 1 ? "" : "s"} found.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-[#e8e5dd] px-3 py-2 sm:w-auto">
              <Search size={17} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search by order ID..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full min-w-0 bg-transparent text-base outline-none sm:w-56 sm:text-sm"
              />
            </div>

            <select
              value={status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="w-full max-w-full rounded-xl border border-[#e8e5dd] bg-white px-4 py-2 text-base text-gray-600 outline-none sm:w-auto sm:text-sm"
            >
              {ORDER_STATUS_OPTIONS.map((option) => (
                <option
                  key={option.value || "all"}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {searchIsInvalid ? (
          <div className="py-16 text-center text-red-500">
            Enter a full 24-character order ID to search.
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading orders...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-500">{error}</div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag size={30} className="mx-auto text-gray-400" />
            <h3 className="mt-4 text-lg font-semibold">
              No orders found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {search.trim() || status
                ? "Try adjusting your filters."
                : "Orders will appear here once customers check out."}
            </p>
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[700px] text-start">
              <thead className="border-b border-[#e8e5dd] bg-[#fafaf8]">
                <tr className="text-sm text-gray-500">
                  <th className="p-4">Order</th>
                  <th className="p-4">Customer</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Items</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => {
                  const itemCount = order.items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  );

                  return (
                    <tr
                      key={order._id}
                      className="border-b border-[#e8e5dd] text-sm last:border-0"
                    >
                      <td className="p-4 font-medium">
                        #{order._id.slice(-7).toUpperCase()}
                      </td>
                      <td className="p-4">
                        <p className="break-words font-medium">
                          {order.user?.name ?? "Unknown customer"}
                        </p>
                        <p className="break-all text-xs text-gray-500" dir="ltr">
                          {order.user?.email ?? "—"}
                        </p>
                      </td>
                      <td className="p-4 text-gray-600">
                        {formatOrderDate(order.createdAt)}
                      </td>
                      <td className="p-4 text-gray-600">{itemCount}</td>
                      <td className="p-4 font-medium">
                        {formatOrderCurrency(order.total)}
                      </td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${ORDER_STATUS_STYLES[order.status]}`}
                        >
                          {formatOrderStatus(order.status)}
                        </span>
                      </td>
                      <td className="p-4">
                        <Link
                          href={`/admin/orders/${order._id}`}
                          className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-600 transition hover:bg-blue-100"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!searchIsInvalid && !loading && !error && totalPages > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#e8e5dd] px-5 py-4 sm:flex-row">
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages}
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e8e5dd] px-3 py-2 text-sm text-gray-600 transition hover:bg-[#f2f3ed] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} className="rtl:rotate-180" />
                Previous
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setPage((current) =>
                    Math.min(totalPages, current + 1)
                  );
                }}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-[#e8e5dd] px-3 py-2 text-sm text-gray-600 transition hover:bg-[#f2f3ed] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} className="rtl:rotate-180" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
