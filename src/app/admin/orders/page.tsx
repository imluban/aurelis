"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  X,
  CheckCircle2,
} from "lucide-react";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  district_name: string;
  police_station_name: string | null;
  delivery_address: string;
  delivery_method: string;
  payment_method: string;
  order_status: string;
  payment_status: string;
  subtotal_paisa: number;
  delivery_fee_paisa: number;
  discount_paisa: number;
  total_paisa: number;
  created_at: string;
};

type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  product_sku: string | null;
  product_image_url: string | null;
  variant_id: string | null;
  variant_name: string | null;
  quantity: number;
  unit_price_paisa: number;
  line_total_paisa: number;
};

type OrderDetails = {
  order: Order;
  items: OrderItem[];
};

const filters = [
  { label: "All orders", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Confirmed", value: "confirmed" },
  { label: "Processing", value: "processing" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
];

const orderStatuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
];

const formatPrice = (paisa: number) =>
  `৳${(Number(paisa || 0) / 100).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function statusStyle(status: string) {
  switch (status) {
    case "delivered":
    case "paid":
      return "bg-green-50 text-green-700";
    case "cancelled":
    case "failed":
      return "bg-red-50 text-red-700";
    case "shipped":
    case "processing":
      return "bg-blue-50 text-blue-700";
    case "confirmed":
      return "bg-purple-50 text-purple-700";
    default:
      return "bg-amber-50 text-amber-700";
  }
}

function humanize(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams({
        status,
        page: String(page),
      });

      const response = await fetch(`/api/admin/orders?${params}`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load orders.");
      }

      setOrders(result.orders ?? []);
      setTotal(result.pagination?.total ?? 0);
      setTotalPages(result.pagination?.totalPages ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    let cancelled = false;

    async function fetchOrders() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          status,
          page: String(page),
        });

        const response = await fetch(`/api/admin/orders?${params}`, {
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Unable to load orders.");
        }

        if (cancelled) return;

        setOrders(result.orders ?? []);
        setTotal(result.pagination?.total ?? 0);
        setTotalPages(result.pagination?.totalPages ?? 0);
      } catch (err) {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchOrders();

    return () => {
      cancelled = true;
    };
  }, [status, page]);

  const openDetails = async (orderId: string) => {
    if (selectedOrder === orderId) {
      setSelectedOrder(null);
      setDetails(null);
      setDetailsError("");
      setActionMessage("");
      return;
    }

    setSelectedOrder(orderId);
    setDetails(null);
    setDetailsError("");
    setActionMessage("");
    setDetailsLoading(true);

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load order details.");
      }

      setDetails({
        order: result.order,
        items: result.items ?? [],
      });
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const updateOrder = async (
    orderId: string,
    action: "status" | "payment",
    value: string,
  ) => {
    setActionBusy(true);
    setActionMessage("");

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action, value }),
      });

      const result = (await response.json()) as {
        success?: boolean;
        message?: string;
        order?: Order;
      };

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Update failed.");
      }

      if (result.order) {
        setDetails((current) =>
          current
            ? {
                ...current,
                order: result.order!,
              }
            : current,
        );

        setOrders((current) =>
          current.map((order) =>
            order.id === orderId ? { ...order, ...result.order } : order,
          ),
        );
      }

      setActionMessage(result.message || "Updated successfully.");
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setActionBusy(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return orders;

    return orders.filter((order) =>
      [
        order.order_number,
        order.customer_name,
        order.customer_phone,
        order.customer_email ?? "",
      ].some((value) => value.toLowerCase().includes(term)),
    );
  }, [orders, search]);

  return (
    <main className="min-h-screen bg-[#f8f4ed] px-4 py-8 text-[#350817] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/admin"
          className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-[#806b70] transition hover:text-[#470d20]"
        >
          <ArrowLeft size={16} />
          Back to dashboard
        </Link>

        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-[#a1847b]">
              AURELIS Administration
            </p>

            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Orders
            </h1>

            <p className="mt-2 text-sm text-[#806b70]">
              View customer orders, purchased products and delivery details.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e8dece] bg-white px-5 py-3 text-sm font-semibold transition hover:bg-[#f1e8d8] disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh orders
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#e8dece] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#806b70]">Total orders</p>
              <ShoppingBag size={19} className="text-[#a1847b]" />
            </div>

            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {total.toLocaleString("en-BD")}
            </p>
          </div>

          <div className="rounded-2xl border border-[#e8dece] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#806b70]">Current page</p>
              <Package size={19} className="text-[#a1847b]" />
            </div>

            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {page}{" "}
              <span className="text-lg text-[#a1847b]">
                / {totalPages || 1}
              </span>
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#e8dece] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => {
                  setStatus(filter.value);
                  setPage(1);
                  setSelectedOrder(null);
                  setDetails(null);
                  setActionMessage("");
                }}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  status === filter.value
                    ? "bg-[#470d20] text-[#f8f4ed]"
                    : "bg-[#f8f4ed] text-[#806b70] hover:bg-[#f1e8d8]"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a1847b]"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search orders or customers..."
              className="w-full rounded-full border border-[#e8dece] bg-[#f8f4ed] py-3 pl-11 pr-4 text-sm text-[#350817] outline-none transition placeholder:text-[#a1847b] focus:border-[#806b70]"
            />
          </div>
        </div>

        {error && (
          <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
            <p>{error}</p>

            <button
              type="button"
              onClick={() => void loadOrders()}
              className="font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-[#e8dece] bg-white">
          <div className="flex items-center justify-between border-b border-[#eee5d9] px-5 py-4">
            <h2 className="font-semibold">Order list</h2>

            <span className="text-xs text-[#806b70]">
              {filteredOrders.length} shown
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-[#806b70]">
              <LoaderCircle size={20} className="animate-spin" />
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <ShoppingBag size={30} className="mb-4 text-[#b9a58a]" />

              <p className="font-semibold">No orders found</p>

              <p className="mt-1 text-sm text-[#806b70]">
                {search
                  ? "Try another search term."
                  : "Orders matching this filter will appear here."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#eee5d9]">
              {filteredOrders.map((order) => {
                const isSelected = selectedOrder === order.id;

                return (
                  <div key={order.id}>
                    <button
                      type="button"
                      onClick={() => void openDetails(order.id)}
                      className="grid w-full gap-3 px-5 py-5 text-left transition hover:bg-[#fcfaf6] sm:grid-cols-[1.3fr_1fr_1fr_auto] sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold">{order.order_number}</p>

                        <p className="mt-1 truncate text-sm text-[#806b70]">
                          {order.customer_name}
                        </p>

                        <p className="mt-1 text-xs text-[#a1847b]">
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm font-semibold">
                          {formatPrice(order.total_paisa)}
                        </p>

                        <p className="mt-1 text-xs text-[#806b70]">
                          {humanize(order.payment_method)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.order_status)}`}
                        >
                          {humanize(order.order_status)}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.payment_status)}`}
                        >
                          {humanize(order.payment_status)}
                        </span>
                      </div>

                      <span className="text-xs font-semibold text-[#806b70]">
                        {isSelected ? "Close ↑" : "Details ↓"}
                      </span>
                    </button>

                    {isSelected && (
                      <div className="border-t border-[#eee5d9] bg-[#fcfaf6] px-5 py-6">
                        {detailsLoading ? (
                          <div className="flex min-h-32 items-center justify-center gap-3 text-sm text-[#806b70]">
                            <LoaderCircle size={20} className="animate-spin" />
                            Loading order details...
                          </div>
                        ) : detailsError ? (
                          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-red-700">
                            <p>{detailsError}</p>

                            <button
                              type="button"
                              onClick={() => void openDetails(order.id)}
                              className="font-semibold underline"
                            >
                              Retry
                            </button>
                          </div>
                        ) : details ? (
                          <div className="space-y-7">
                            <div className="flex items-center justify-between">
                              <h3 className="font-semibold">Order details</h3>

                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrder(null);
                                  setDetails(null);
                                  setActionMessage("");
                                }}
                                className="rounded-full p-2 text-[#806b70] transition hover:bg-[#f1e8d8]"
                                aria-label="Close order details"
                              >
                                <X size={17} />
                              </button>
                            </div>

                            {/* Order and payment management */}
                            <section className="rounded-2xl border border-[#e8dece] bg-white p-5">
                              <div className="mb-5">
                                <p className="text-xs font-bold uppercase tracking-wider text-[#a1847b]">
                                  Order management
                                </p>

                                <p className="mt-1 text-sm text-[#806b70]">
                                  Update the fulfilment progress and verify
                                  payments.
                                </p>
                              </div>

                              <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                  <label
                                    htmlFor={`order-status-${details.order.id}`}
                                    className="mb-2 block text-sm font-semibold"
                                  >
                                    Order status
                                  </label>

                                  <select
                                    id={`order-status-${details.order.id}`}
                                    value={details.order.order_status}
                                    disabled={
                                      actionBusy ||
                                      details.order.order_status ===
                                        "cancelled" ||
                                      details.order.order_status === "delivered"
                                    }
                                    onChange={(event) =>
                                      void updateOrder(
                                        details.order.id,
                                        "status",
                                        event.target.value,
                                      )
                                    }
                                    className="w-full rounded-xl border border-[#e8dece] bg-[#f8f4ed] px-4 py-3 text-sm font-semibold text-[#350817] outline-none transition focus:border-[#806b70] disabled:cursor-not-allowed disabled:opacity-60"
                                  >
                                    {orderStatuses.map((item) => (
                                      <option key={item} value={item}>
                                        {humanize(item)}
                                      </option>
                                    ))}
                                  </select>

                                  <p className="mt-2 text-xs text-[#806b70]">
                                    Status can move forward through the
                                    fulfilment process.
                                  </p>
                                </div>

                                <div>
                                  <p className="mb-2 block text-sm font-semibold">
                                    Payment status
                                  </p>

                                  <div className="flex min-h-12 flex-wrap items-center gap-3">
                                    <span
                                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyle(details.order.payment_status)}`}
                                    >
                                      {humanize(details.order.payment_status)}
                                    </span>

                                    {details.order.payment_status === "paid" ? (
                                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700">
                                        <CheckCircle2 size={15} />
                                        Verified
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={
                                          actionBusy ||
                                          !["unpaid", "pending"].includes(
                                            details.order.payment_status,
                                          )
                                        }
                                        onClick={() =>
                                          void updateOrder(
                                            details.order.id,
                                            "payment",
                                            "paid",
                                          )
                                        }
                                        className="rounded-full bg-[#470d20] px-4 py-2.5 text-xs font-bold !text-[#f8f4ed] transition hover:bg-[#350817] disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        {actionBusy
                                          ? "Updating..."
                                          : "Mark as paid"}
                                      </button>
                                    )}
                                  </div>

                                  <p className="mt-2 text-xs text-[#806b70]">
                                    Only mark as paid after confirming that the
                                    payment was actually received.
                                  </p>
                                </div>
                              </div>

                              {actionMessage && (
                                <div
                                  className={`mt-5 rounded-xl border p-3 text-sm ${
                                    actionMessage
                                      .toLowerCase()
                                      .includes("success") ||
                                    actionMessage
                                      .toLowerCase()
                                      .includes("updated")
                                      ? "border-green-200 bg-green-50 text-green-700"
                                      : "border-[#e8dece] bg-[#f8f4ed] text-[#806b70]"
                                  }`}
                                  role="status"
                                >
                                  {actionMessage}
                                </div>
                              )}

                              {actionBusy && (
                                <p className="mt-3 flex items-center gap-2 text-xs text-[#806b70]">
                                  <LoaderCircle
                                    size={14}
                                    className="animate-spin"
                                  />
                                  Saving changes...
                                </p>
                              )}

                              <p className="mt-4 border-t border-[#eee5d9] pt-4 text-xs leading-relaxed text-[#806b70]">
                                Payment verification is manual. COD orders
                                should only be marked paid after collection.
                                Cancellation and refund handling are managed
                                separately.
                              </p>
                            </section>

                            {/* Purchased items */}
                            <div>
                              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#a1847b]">
                                Purchased items ({details.items.length})
                              </p>

                              {details.items.length === 0 ? (
                                <p className="rounded-xl border border-[#e8dece] bg-white p-5 text-sm text-[#806b70]">
                                  No item records found for this order.
                                </p>
                              ) : (
                                <div className="space-y-3">
                                  {details.items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="flex flex-col gap-4 rounded-xl border border-[#e8dece] bg-white p-4 sm:flex-row sm:items-center"
                                    >
                                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#f1e8d8]">
                                        {item.product_image_url ? (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={item.product_image_url}
                                            alt={item.product_name}
                                            className="h-full w-full object-cover"
                                          />
                                        ) : (
                                          <div className="flex h-full items-center justify-center text-[#b9a58a]">
                                            <Package size={25} />
                                          </div>
                                        )}
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <p className="font-semibold">
                                          {item.product_name}
                                        </p>

                                        {item.variant_name && (
                                          <p className="mt-1 text-sm text-[#806b70]">
                                            Variant: {item.variant_name}
                                          </p>
                                        )}

                                        {item.product_sku && (
                                          <p className="mt-1 text-xs text-[#a1847b]">
                                            SKU: {item.product_sku}
                                          </p>
                                        )}
                                      </div>

                                      <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end">
                                        <p className="text-sm text-[#806b70]">
                                          {formatPrice(item.unit_price_paisa)} ×{" "}
                                          {item.quantity}
                                        </p>

                                        <p className="font-semibold">
                                          {formatPrice(item.line_total_paisa)}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Customer, delivery and payment summary */}
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                              <div>
                                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#a1847b]">
                                  Customer
                                </p>

                                <p className="text-sm font-semibold">
                                  {details.order.customer_name}
                                </p>

                                <p className="mt-1 text-sm">
                                  {details.order.customer_phone}
                                </p>

                                <p className="mt-1 break-all text-sm text-[#806b70]">
                                  {details.order.customer_email ||
                                    "No email provided"}
                                </p>
                              </div>

                              <div>
                                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#a1847b]">
                                  Delivery address
                                </p>

                                <p className="text-sm">
                                  {details.order.delivery_address}
                                </p>

                                <p className="mt-1 text-sm text-[#806b70]">
                                  {[
                                    details.order.police_station_name,
                                    details.order.district_name,
                                  ]
                                    .filter(Boolean)
                                    .join(", ")}
                                </p>

                                <p className="mt-1 text-xs text-[#806b70]">
                                  {humanize(details.order.delivery_method)}{" "}
                                  delivery
                                </p>
                              </div>

                              <div>
                                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#a1847b]">
                                  Payment summary
                                </p>

                                <div className="space-y-1 text-sm">
                                  <div className="flex justify-between gap-3">
                                    <span className="text-[#806b70]">
                                      Subtotal
                                    </span>
                                    <span>
                                      {formatPrice(
                                        details.order.subtotal_paisa,
                                      )}
                                    </span>
                                  </div>

                                  <div className="flex justify-between gap-3">
                                    <span className="text-[#806b70]">
                                      Delivery
                                    </span>
                                    <span>
                                      {formatPrice(
                                        details.order.delivery_fee_paisa,
                                      )}
                                    </span>
                                  </div>

                                  <div className="flex justify-between gap-3">
                                    <span className="text-[#806b70]">
                                      Discount
                                    </span>
                                    <span>
                                      {formatPrice(
                                        details.order.discount_paisa,
                                      )}
                                    </span>
                                  </div>

                                  <div className="flex justify-between gap-3 border-t border-[#e8dece] pt-2 font-semibold">
                                    <span>Total</span>
                                    <span>
                                      {formatPrice(details.order.total_paisa)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#eee5d9] px-5 py-4">
            <p className="text-xs text-[#806b70]">
              Page {page} of {totalPages || 1}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => {
                  setPage((current) => Math.max(1, current - 1));
                  setSelectedOrder(null);
                  setDetails(null);
                }}
                className="rounded-full border border-[#e8dece] p-2 transition hover:bg-[#f8f4ed] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => {
                  setPage((current) => Math.min(totalPages, current + 1));
                  setSelectedOrder(null);
                  setDetails(null);
                }}
                className="rounded-full border border-[#e8dece] p-2 transition hover:bg-[#f8f4ed] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
