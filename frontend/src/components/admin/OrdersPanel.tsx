import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useGetAdminOrdersQuery,
  useUpdateAdminOrderStatusMutation,
} from "../../store/api";
import type { Order, OrderStatus } from "../../types/api";
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
  VALID_NEXT_ORDER_STATUSES,
} from "../../utils/format";
import { type Column, DataTable } from "../ui/DataTable";
import { Pagination } from "../ui/Pagination";
import { StatusBadge } from "../ui/StatusBadge";

export function OrdersPanel() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAdminOrdersQuery({ page });
  const [updateStatus] = useUpdateAdminOrderStatusMutation();

  const handleTransition = async (order: Order, nextStatus: OrderStatus) => {
    if (!order.id) return;
    try {
      await updateStatus({ id: order.id, status: nextStatus }).unwrap();
      showToast(`Order ${order.order_id} moved to ${nextStatus}`, "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  type OrderRow = Order & { id: number };

  const columns: Column<OrderRow>[] = [
    {
      key: "order",
      header: "Order",
      render: (o) => (
        <div>
          <p className="font-medium text-gray-900">{o.order_id}</p>
          <p className="text-xs text-gray-500">{o.user_email}</p>
        </div>
      ),
    },
    { key: "total", header: "Total", render: (o) => formatCurrency(o.total) },
    {
      key: "status",
      header: "Status",
      render: (o) => <StatusBadge status={o.status} />,
    },
    {
      key: "payment",
      header: "Payment",
      render: (o) => <StatusBadge status={o.payment_status} kind="payment" />,
    },
    { key: "date", header: "Placed", render: (o) => formatDate(o.created_at) },
    {
      key: "transition",
      header: "Transition",
      render: (o) => {
        const nextOptions = VALID_NEXT_ORDER_STATUSES[o.status] ?? [];
        if (nextOptions.length === 0)
          return <span className="text-xs text-gray-400">Final</span>;
        return (
          <select
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value as OrderStatus;
              if (val) void handleTransition(o, val);
              e.target.value = "";
            }}
            className="input-field py-1 px-2 text-xs w-32"
          >
            <option value="">Move to...</option>
            {nextOptions.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        );
      },
    },
  ];

  const rows = (data?.results ?? []).filter(
    (o): o is OrderRow => o.id !== null,
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Manage Orders</h2>
      <DataTable columns={columns} rows={rows} isLoading={isLoading} />
      <Pagination
        page={page}
        totalCount={data?.count ?? 0}
        onPageChange={setPage}
      />
    </div>
  );
}
