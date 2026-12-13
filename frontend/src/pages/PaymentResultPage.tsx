import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
} from "@heroicons/react/24/outline";
import { useEffect, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { Spinner } from "../components/ui/Spinner";
import { useCompleteMockPaymentMutation, useGetOrderQuery } from "../store/api";
import { formatCurrency } from "../utils/format";

interface PaymentResultPageProps {
  mode: "success" | "fail" | "cancel";
}

const MODE_COPY = {
  success: {
    title: "Payment Confirmed",
    subtitle: "Your booking is confirmed and our team will reach out shortly.",
    icon: CheckCircleIcon,
    color: "text-green-600",
  },
  fail: {
    title: "Payment Failed",
    subtitle:
      "We could not complete your payment. You can retry from your order page.",
    icon: XCircleIcon,
    color: "text-red-600",
  },
  cancel: {
    title: "Payment Cancelled",
    subtitle: "You cancelled the payment session. No charges were made.",
    icon: ExclamationTriangleIcon,
    color: "text-amber-600",
  },
};

export default function PaymentResultPage({ mode }: PaymentResultPageProps) {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const isMock = searchParams.get("mock") === "1";
  const triggeredRef = useRef(false);

  const [completeMock, { isLoading: completingMock }] =
    useCompleteMockPaymentMutation();
  const { data: order, isLoading } = useGetOrderQuery(orderId ?? "", {
    skip: !orderId,
  });

  useEffect(() => {
    if (mode === "success" && isMock && orderId && !triggeredRef.current) {
      triggeredRef.current = true;
      void completeMock(orderId);
    }
  }, [mode, isMock, orderId, completeMock]);

  const copy = MODE_COPY[mode];
  const Icon = copy.icon;

  return (
    <div className="page-enter max-w-xl mx-auto px-4 py-14">
      <div className="card text-center space-y-4">
        {completingMock || isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            <Icon className={`h-14 w-14 mx-auto ${copy.color}`} />
            <h1 className="text-2xl font-bold text-gray-900">{copy.title}</h1>
            <p className="text-sm text-gray-600">{copy.subtitle}</p>
            {order && (
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-left space-y-1">
                <p>
                  <strong>Order:</strong> {order.order_id}
                </p>
                <p>
                  <strong>Status:</strong> {order.status} (
                  {order.payment_status})
                </p>
                <p>
                  <strong>Total:</strong> {formatCurrency(order.total)}
                </p>
              </div>
            )}
            <div className="flex justify-center gap-3 pt-2">
              {orderId && Number(orderId) > 0 && (
                <Link
                  to={`/dashboard/orders/${orderId}`}
                  className="btn-primary"
                >
                  View Order Details
                </Link>
              )}
              <Link to="/services" className="btn-secondary">
                Browse Services
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
