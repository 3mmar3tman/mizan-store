"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  Loader2,
  Mail,
  ShoppingBag,
} from "lucide-react";

import {
  getAdminCustomerById,
  type Customer,
  type CustomerOrder,
} from "@/services/admin.service";
import {
  ORDER_STATUS_STYLES,
  formatOrderCurrency,
  formatOrderDate,
  formatOrderStatus,
} from "@/lib/order";

export default function CustomerDetailClient() {
  const params = useParams();
  const customerId = params.id as string;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCustomer = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminCustomerById(customerId);

        setCustomer(data.customer);
        setOrders(data.orders);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load customer"
        );
      } finally {
        setLoading(false);
      }
    };

    if (customerId) {
      fetchCustomer();
    }
  }, [customerId]);

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#8b6b3d]" />
      </div>
    );
  }

  if (error && !customer) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-red-600">{error}</p>

        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-2 text-sm text-[#8b6b3d] hover:underline"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          Back to Customers
        </Link>
      </div>
    );
  }

  if (!customer) return null;

  const summary = [
    {
      label: "Total Orders",
      value: customer.ordersCount,
    },
    {
      label: "Delivered Orders",
      value: customer.deliveredOrders,
    },
    {
      label: "Total Spent",
      value: formatOrderCurrency(customer.totalSpent),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <Link
          href="/admin/customers"
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#8b6b3d]"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          Back to Customers
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#344536] text-xl font-semibold text-white">
            {customer.name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="break-words text-2xl font-bold text-gray-900">
                {customer.name}
              </h1>

              {customer.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                  <BadgeCheck size={12} />
                  Verified
                </span>
              )}
            </div>

            <p className="mt-1 text-sm text-gray-500">
              Customer since {formatOrderDate(customer.createdAt)}
            </p>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {summary.map((item) => (
          <div
            key={item.label}
            className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-5 sm:p-6"
          >
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-4 break-words text-3xl font-semibold">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Profile */}
      <section className="rounded-2xl border border-[#e8e5dd] bg-white p-6">
        <p className="text-sm font-semibold text-gray-900">
          Profile information
        </p>

        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <Mail size={18} className="mt-0.5 text-[#8b6b3d]" />
            <div>
              <dt className="text-gray-500">Email</dt>
              <dd className="break-all font-medium" dir="ltr">{customer.email}</dd>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays size={18} className="mt-0.5 text-[#8b6b3d]" />
            <div>
              <dt className="text-gray-500">Registered</dt>
              <dd className="font-medium">
                {formatOrderDate(customer.createdAt)}
              </dd>
            </div>
          </div>

          <div className="break-all text-xs text-gray-400 sm:col-span-2">
            Customer ID: {customer._id}
          </div>
        </dl>
      </section>

      {/* Order history */}
      <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="border-b border-[#e8e5dd] p-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <ShoppingBag size={18} className="text-[#8b6b3d]" />
            Order History
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Every order placed by this customer, newest first.
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="py-16 text-center">
            <ShoppingBag size={30} className="mx-auto text-gray-400" />
            <h3 className="mt-4 text-lg font-semibold">
              No orders yet
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              This customer has not placed any orders.
            </p>
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[600px] text-start">
              <thead className="border-b border-[#e8e5dd] bg-[#fafaf8]">
                <tr className="text-sm text-gray-500">
                  <th className="p-4">Order</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Total</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => (
                  <tr
                    key={order._id}
                    className="border-b border-[#e8e5dd] text-sm last:border-0"
                  >
                    <td className="p-4 font-medium">
                      #{order._id.slice(-7).toUpperCase()}
                    </td>
                    <td className="p-4 text-gray-600">
                      {formatOrderDate(order.createdAt)}
                    </td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${ORDER_STATUS_STYLES[order.status]}`}
                      >
                        {formatOrderStatus(order.status)}
                      </span>
                    </td>
                    <td className="p-4 font-medium">
                      {formatOrderCurrency(order.total)}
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
