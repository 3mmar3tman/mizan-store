"use client";

import Link from "next/link";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  getAdminCustomers,
  type Customer,
} from "@/services/admin.service";
import {
  formatOrderCurrency,
  formatOrderDate,
} from "@/lib/order";

const PAGE_LIMIT = 10;

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);

        const data = await getAdminCustomers({
          page,
          limit: PAGE_LIMIT,
          search: search.trim() || undefined,
        });

        if (!active) return;

        setCustomers(data.customers);
        setTotalCustomers(data.pagination.totalCustomers);
        setTotalPages(data.pagination.totalPages);
      } catch (err) {
        if (!active) return;

        setCustomers([]);
        setError(
          err instanceof Error ? err.message : "Failed to load customers"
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
  }, [page, search]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    setLoading(true);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <p className="text-sm text-gray-500">Management / Customers</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight">
          Customers
        </h2>
        <p className="mt-2 text-sm text-gray-500">
          View registered customers and their order activity. Total
          spent reflects delivered orders.
        </p>
      </div>

      {/* Customers Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e8e5dd] bg-white">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e8e5dd] p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold">All Customers</h3>
            <p className="mt-1 text-sm text-gray-500">
              {totalCustomers} customer
              {totalCustomers === 1 ? "" : "s"} found.
            </p>
          </div>

          <div className="flex w-full min-w-0 items-center gap-2 rounded-xl border border-[#e8e5dd] px-3 py-2 sm:w-auto">
            <Search size={17} className="text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full min-w-0 bg-transparent text-base outline-none sm:w-64 sm:text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading customers...
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-500">{error}</div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center">
            <Users size={30} className="mx-auto text-gray-400" />
            <h3 className="mt-4 text-lg font-semibold">
              No customers found
            </h3>
            <p className="mt-2 text-sm text-gray-500">
              {search.trim()
                ? "Try a different name or email."
                : "Customers will appear here after they register."}
            </p>
          </div>
        ) : (
          <div className="max-w-full overflow-x-auto">
            <table className="w-full min-w-[760px] text-start">
              <thead className="border-b border-[#e8e5dd] bg-[#fafaf8]">
                <tr className="text-sm text-gray-500">
                  <th className="p-4">Customer</th>
                  <th className="p-4">Registered</th>
                  <th className="p-4">Orders</th>
                  <th className="p-4">Total spent</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {customers.map((customer) => (
                  <tr
                    key={customer._id}
                    className="border-b border-[#e8e5dd] text-sm last:border-0"
                  >
                    <td className="p-4">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <p className="break-words font-medium">{customer.name}</p>
                        {customer.isVerified && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-medium text-green-700">
                            <BadgeCheck size={12} />
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="break-all text-xs text-gray-500" dir="ltr">
                        {customer.email}
                      </p>
                    </td>
                    <td className="p-4 text-gray-600">
                      {formatOrderDate(customer.createdAt)}
                    </td>
                    <td className="p-4 text-gray-600">
                      {customer.ordersCount}
                    </td>
                    <td className="p-4 font-medium">
                      {formatOrderCurrency(customer.totalSpent)}
                    </td>
                    <td className="p-4">
                      <Link
                        href={`/admin/customers/${customer._id}`}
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

        {!loading && !error && totalPages > 0 && (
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
