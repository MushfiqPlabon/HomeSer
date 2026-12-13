import type { ApiErrorBody, OrderStatus, PaymentStatus } from "../types/api";

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  draft: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  refunded: "bg-purple-100 text-purple-800",
  disputed: "bg-orange-100 text-orange-800",
};

export const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus | "completed",
  string
> = {
  unpaid: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  completed: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  refunded: "bg-purple-100 text-purple-800",
  disputed: "bg-orange-100 text-orange-800",
};

export const VALID_NEXT_ORDER_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  draft: ["pending", "cancelled"],
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["completed", "cancelled"],
  completed: ["refunded", "disputed"],
  cancelled: [],
  refunded: ["disputed"],
  disputed: ["refunded", "completed"],
};

export function formatCurrency(
  value: string | number | null | undefined,
  currency = "৳",
): string {
  const num = Number(value ?? 0);
  return `${currency}${Number.isFinite(num) ? num.toFixed(2) : "0.00"}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong.",
): string {
  if (!error || typeof error !== "object") return fallback;

  const maybeRtk = error as {
    data?: ApiErrorBody | string;
    error?: string;
    message?: string;
  };
  if (typeof maybeRtk.data === "string" && maybeRtk.data.trim()) {
    return maybeRtk.data;
  }
  if (maybeRtk.data && typeof maybeRtk.data === "object") {
    if (maybeRtk.data.message) return maybeRtk.data.message;
    if (maybeRtk.data.detail) return maybeRtk.data.detail;
    const firstVal = Object.values(maybeRtk.data)[0];
    if (Array.isArray(firstVal) && firstVal[0]) return String(firstVal[0]);
    if (typeof firstVal === "string") return firstVal;
  }
  if (maybeRtk.error) return maybeRtk.error;
  if (maybeRtk.message) return maybeRtk.message;
  return fallback;
}
