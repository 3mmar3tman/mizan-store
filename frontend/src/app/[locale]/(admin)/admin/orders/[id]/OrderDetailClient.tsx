"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Loader2,
  MapPin,
  Package,
  User,
} from "lucide-react";

import {
  getAdminOrderById,
  updateAdminOrderStatus,
  type ForwardOrderStatus,
  type Order,
} from "@/services/admin.service";
import {
  ORDER_FORWARD_TRANSITIONS,
  ORDER_STATUS_STYLES,
  formatOrderCurrency,
  formatOrderDate,
  formatOrderStatus,
} from "@/lib/order";

export default function OrderDetailClient() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingStatus, setUpdatingStatus] =
    useState<ForwardOrderStatus | null>(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getAdminOrderById(orderId);

        setOrder(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load order"
        );
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  const handleStatusUpdate = async (status: ForwardOrderStatus) => {
    if (!order) return;

    try {
      setUpdatingStatus(status);
      setActionError("");

      const updatedOrder = await updateAdminOrderStatus(
        order._id,
        status
      );

      setOrder(updatedOrder);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update order status"
      );
    } finally {
      setUpdatingStatus(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#8b6b3d]" />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-sm text-red-600">{error}</p>

        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-2 text-sm text-[#8b6b3d] hover:underline"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          Back to Orders
        </Link>
      </div>
    );
  }

  if (!order) return null;

  const nextStatuses = ORDER_FORWARD_TRANSITIONS[order.status];
  const itemCount = order.items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <Link
          href="/admin/orders"
          className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#8b6b3d]"
        >
          <ArrowLeft size={16} className="rtl:rotate-180" />
          Back to Orders
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">
            Order #{order._id.slice(-7).toUpperCase()}
          </h1>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${ORDER_STATUS_STYLES[order.status]}`}
          >
            {formatOrderStatus(order.status)}
          </span>
        </div>

        <p className="mt-1 text-sm text-gray-500">
          Placed {formatOrderDate(order.createdAt)} · {itemCount} item
          {itemCount === 1 ? "" : "s"}
        </p>
      </div>

      {/* Customer and shipping */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <User size={18} className="text-[#8b6b3d]" />
            Customer
          </div>

          <div className="mt-4 space-y-1 text-sm">
            <p className="font-medium">
              {order.user?.name ?? "Unknown customer"}
            </p>
            <p className="break-all text-gray-500" dir="ltr">
              {order.user?.email ?? "No email available"}
            </p>
            {order.user?._id && (
              <p className="break-all text-xs text-gray-400">
                Customer ID: {order.user._id}
              </p>
            )}
          </div>
        </section>

        <section className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <MapPin size={18} className="text-[#8b6b3d]" />
            Shipping address
          </div>

          <div className="mt-4 space-y-1 text-sm text-gray-600">
            <p className="font-medium text-gray-900">
              {order.shippingAddress.fullName}
            </p>
            <p>{order.shippingAddress.phone}</p>
            <p>
              {order.shippingAddress.street},{" "}
              {order.shippingAddress.city}
            </p>
          </div>
        </section>
      </div>

      {/* Items */}
      <section className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="flex items-center gap-2 border-b border-[#e8e5dd] p-6 text-sm font-semibold text-gray-900">
          <Package size={18} className="text-[#8b6b3d]" />
          Items
        </div>

        <div className="max-w-full overflow-x-auto">
          <table className="w-full min-w-[600px] text-start">
            <thead className="border-b border-[#e8e5dd] bg-[#fafaf8]">
              <tr className="text-sm text-gray-500">
                <th className="p-4">Product</th>
                <th className="p-4">Unit price</th>
                <th className="p-4">Quantity</th>
                <th className="p-4 text-end">Line total</th>
              </tr>
            </thead>

            <tbody>
              {order.items.map((item, index) => (
                <tr
                  key={`${item.product}-${index}`}
                  className="border-b border-[#e8e5dd] text-sm last:border-0"
                >
                  <td className="p-4 font-medium">{item.name}</td>
                  <td className="p-4 text-gray-600">
                    {formatOrderCurrency(item.price)}
                  </td>
                  <td className="p-4 text-gray-600">
                    {item.quantity}
                  </td>
                  <td className="p-4 text-end font-medium">
                    {formatOrderCurrency(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Summary and status actions */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <CreditCard size={18} className="text-[#8b6b3d]" />
            Payment summary
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Subtotal</dt>
              <dd>{formatOrderCurrency(order.subtotal)}</dd>
            </div>

            <div className="flex items-center justify-between">
              <dt className="text-gray-500">Shipping fee</dt>
              <dd>{formatOrderCurrency(order.shippingFee)}</dd>
            </div>

            <div className="flex items-center justify-between border-t border-[#e8e5dd] pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatOrderCurrency(order.total)}</dd>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500">
              <dt>Payment method</dt>
              <dd className="capitalize">
                {order.paymentMethod.replaceAll("_", " ")}
              </dd>
            </div>
          </dl>
        </section>

        <section className="min-w-0 rounded-2xl border border-[#e8e5dd] bg-white p-4 sm:p-6">
          <p className="text-sm font-semibold text-gray-900">
            Update status
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Statuses can only move forward through the fulfillment flow.
          </p>

          {actionError && (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {actionError}
            </p>
          )}

          {nextStatuses.length === 0 ? (
            <p className="mt-4 text-sm text-gray-500">
              No further status changes are available for this order.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-3">
              {nextStatuses.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatusUpdate(status)}
                  disabled={updatingStatus !== null}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#344536] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#263629] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingStatus === status && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  Mark as {formatOrderStatus(status)}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
