import { useState } from "react";
import { Link } from "react-router";
import { EmptyState } from "../components/ui/EmptyState";
import { Pagination } from "../components/ui/Pagination";
import { Spinner } from "../components/ui/Spinner";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useGetMyOrdersQuery } from "../store/api";
import { formatCurrency, formatDate } from "../utils/format";

export default function OrdersPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const { data, isLoading } = useGetMyOrdersQuery({
    page,
    status: statusFilter || undefined,
  });

  const orders = data?.results ?? [];

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/dashboard"
            className="text-sm text-primary-600 hover:underline"
          >
            &larr; Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 mt-1">My Orders</h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field sm:w-48"
          aria-label="Filter orders by status"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="You don't have any orders matching this filter."
          action={
            <Link to="/services" className="btn-primary">
              Browse Services
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <p className="font-bold text-gray-900">{order.order_id}</p>
                <p className="text-xs text-gray-500">
                  Placed {formatDate(order.created_at)} &middot;{" "}
                  {order.total_items} item(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={order.status} />
                <StatusBadge status={order.payment_status} kind="payment" />
                <span className="font-bold text-gray-900">
                  {formatCurrency(order.total)}
                </span>
                <Link
                  to={`/dashboard/orders/${order.id}`}
                  className="btn-secondary text-sm py-1.5 px-3"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
          <Pagination
            page={page}
            totalCount={data?.count ?? 0}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
