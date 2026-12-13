import { Link, useParams } from "react-router";
import { Spinner } from "../components/ui/Spinner";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useToast } from "../context/ToastContext";
import {
  useCancelOrderMutation,
  useDisputePaymentMutation,
  useGetOrderQuery,
} from "../store/api";
import { formatCurrency, formatDate, getErrorMessage } from "../utils/format";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const { data: order, isLoading } = useGetOrderQuery(id ?? "", { skip: !id });
  const [cancelOrder, { isLoading: isCancelling }] = useCancelOrderMutation();
  const [disputePayment, { isLoading: isDisputing }] =
    useDisputePaymentMutation();

  const handleCancel = async () => {
    if (!order?.id || !window.confirm("Cancel this order?")) return;
    try {
      await cancelOrder(order.id).unwrap();
      showToast("Order cancelled", "info");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDispute = async () => {
    if (!order?.payment) return;
    const reason = window.prompt("Describe the reason for your dispute:");
    if (!reason?.trim()) return;
    try {
      await disputePayment({
        paymentId: order.payment.id,
        reason: reason.trim(),
      }).unwrap();
      showToast("Dispute submitted", "info");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Order not found</h1>
        <Link to="/dashboard/orders" className="btn-primary mt-4">
          Back to Orders
        </Link>
      </div>
    );
  }

  const canCancel = order.status === "pending" || order.status === "confirmed";
  const canDispute = order.payment?.status === "completed";

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/dashboard/orders"
        className="text-sm text-primary-600 hover:underline"
      >
        &larr; Back to Orders
      </Link>

      <div className="card space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Order {order.order_id}
            </h1>
            <p className="text-sm text-gray-500">
              Placed on {formatDate(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} kind="payment" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm bg-gray-50 p-4 rounded-lg">
          <div>
            <p className="text-gray-500">Customer</p>
            <p className="font-medium text-gray-900">{order.customer_name}</p>
          </div>
          <div>
            <p className="text-gray-500">Phone</p>
            <p className="font-medium text-gray-900">{order.customer_phone}</p>
          </div>
          <div>
            <p className="text-gray-500">Address</p>
            <p className="font-medium text-gray-900">
              {order.customer_address}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-semibold text-gray-900">Booked Services</h2>
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between py-2 border-b border-gray-100 text-sm"
            >
              <div>
                <Link
                  to={`/services/${item.service_id}`}
                  className="font-medium text-gray-900 hover:underline"
                >
                  {item.service_name}
                </Link>
                <p className="text-xs text-gray-500">
                  {formatCurrency(item.unit_price)} &times; {item.quantity}
                </p>
              </div>
              <span className="font-semibold text-gray-900">
                {formatCurrency(item.total_price)}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2">
          <div className="flex gap-3">
            {canCancel && (
              <button
                type="button"
                disabled={isCancelling}
                onClick={() => void handleCancel()}
                className="btn-secondary text-red-600"
              >
                {isCancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}
            {canDispute && (
              <button
                type="button"
                disabled={isDisputing}
                onClick={() => void handleDispute()}
                className="btn-secondary text-amber-700"
              >
                {isDisputing ? "Submitting..." : "Open Dispute"}
              </button>
            )}
          </div>

          <div className="text-sm space-y-1 sm:text-right">
            <p className="text-gray-600">
              Subtotal: {formatCurrency(order.subtotal)}
            </p>
            <p className="text-gray-600">Tax: {formatCurrency(order.tax)}</p>
            <p className="text-lg font-bold text-gray-900">
              Total: {formatCurrency(order.total)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
