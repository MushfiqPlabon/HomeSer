import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useGetAdminPaymentsQuery,
  useRefundPaymentMutation,
} from "../../store/api";
import type { PaymentRecord } from "../../types/api";
import {
  formatCurrency,
  formatDate,
  getErrorMessage,
} from "../../utils/format";
import { type Column, DataTable } from "../ui/DataTable";
import { Pagination } from "../ui/Pagination";
import { StatusBadge } from "../ui/StatusBadge";

export function PaymentsPanel() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAdminPaymentsQuery({ page });
  const [refundPayment] = useRefundPaymentMutation();

  const handleRefund = async (payment: PaymentRecord) => {
    const reason =
      window.prompt(`Refund reason for ${payment.transaction_id}:`) ?? "";
    try {
      await refundPayment({ id: payment.id, reason }).unwrap();
      showToast("Payment refunded", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const columns: Column<PaymentRecord>[] = [
    {
      key: "tx",
      header: "Transaction",
      render: (p) => (
        <div>
          <p className="font-mono text-xs text-gray-900">{p.transaction_id}</p>
          <p className="text-xs text-gray-500">Order {p.order_number}</p>
        </div>
      ),
    },
    { key: "user", header: "Customer", render: (p) => p.user_email },
    {
      key: "amount",
      header: "Amount",
      render: (p) => formatCurrency(p.amount),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => <StatusBadge status={p.status} kind="payment" />,
    },
    { key: "date", header: "Date", render: (p) => formatDate(p.created_at) },
    {
      key: "actions",
      header: "Actions",
      render: (p) =>
        p.status === "completed" || p.status === "disputed" ? (
          <button
            type="button"
            onClick={() => void handleRefund(p)}
            className="text-xs font-medium text-purple-700 hover:text-purple-900"
          >
            Refund
          </button>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">
        Payments & Refunds
      </h2>
      <DataTable
        columns={columns}
        rows={data?.results ?? []}
        isLoading={isLoading}
      />
      <Pagination
        page={page}
        totalCount={data?.count ?? 0}
        onPageChange={setPage}
      />
    </div>
  );
}
