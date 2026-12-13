import type { OrderStatus, PaymentStatus } from "../../types/api";
import { ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from "../../utils/format";

export function StatusBadge({
  status,
  kind = "order",
}: {
  status: string;
  kind?: "order" | "payment";
}) {
  const styleMap =
    kind === "payment" ? PAYMENT_STATUS_STYLES : ORDER_STATUS_STYLES;
  const classes =
    styleMap[status as OrderStatus & PaymentStatus] ??
    "bg-gray-100 text-gray-700";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${classes}`}
    >
      {status.replace("_", " ")}
    </span>
  );
}
