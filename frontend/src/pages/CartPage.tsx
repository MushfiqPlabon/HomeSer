import { TrashIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";
import {
  useGetCartQuery,
  useRemoveFromCartMutation,
  useUpdateCartItemMutation,
} from "../store/api";
import { formatCurrency, getErrorMessage } from "../utils/format";

export default function CartPage() {
  const { showToast } = useToast();
  const { data: cart, isLoading } = useGetCartQuery();
  const [updateItem, { isLoading: isUpdating }] = useUpdateCartItemMutation();
  const [removeItem, { isLoading: isRemoving }] = useRemoveFromCartMutation();

  const handleQuantity = async (serviceId: number, nextQty: number) => {
    try {
      await updateItem({
        service_id: serviceId,
        quantity: Math.max(0, nextQty),
      }).unwrap();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleRemove = async (serviceId: number) => {
    try {
      await removeItem(serviceId).unwrap();
      showToast("Item removed from cart", "info");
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

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="page-enter max-w-3xl mx-auto px-4 py-12">
        <EmptyState
          title="Your cart is empty"
          description="Browse available services and add them to your booking cart."
          action={
            <Link to="/services" className="btn-primary">
              Browse Services
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">
        Your Booking Cart
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <img
                  src={item.service_image || "/images/service_cleaning.png"}
                  alt={item.service_name}
                  className="h-16 w-16 rounded-lg object-cover"
                />
                <div>
                  <Link
                    to={`/services/${item.service_id}`}
                    className="font-semibold text-gray-900 hover:text-primary-600"
                  >
                    {item.service_name}
                  </Link>
                  <p className="text-sm text-gray-600">
                    {formatCurrency(item.unit_price)} each
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="inline-flex items-center border border-gray-300 rounded-lg">
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      void handleQuantity(item.service_id, item.quantity - 1)
                    }
                    className="px-3 py-1 text-gray-700 hover:bg-gray-100"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 text-sm font-medium">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      void handleQuantity(item.service_id, item.quantity + 1)
                    }
                    className="px-3 py-1 text-gray-700 hover:bg-gray-100"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <span className="font-bold text-gray-900 w-24 text-right">
                  {formatCurrency(item.total_price)}
                </span>

                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={() => void handleRemove(item.service_id)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                  aria-label={`Remove ${item.service_name}`}
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="card h-fit space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>
          <div className="space-y-2 text-sm text-gray-600 border-b border-gray-200 pb-4">
            <div className="flex justify-between">
              <span>Subtotal ({cart?.total_items ?? 0} items)</span>
              <span>{formatCurrency(cart?.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span>Tax</span>
              <span>{formatCurrency(cart?.tax)}</span>
            </div>
          </div>
          <div className="flex justify-between text-lg font-bold text-gray-900">
            <span>Total</span>
            <span>{formatCurrency(cart?.total)}</span>
          </div>
          <Link to="/checkout" className="btn-primary w-full py-2.5">
            Proceed to Checkout
          </Link>
        </div>
      </div>
    </div>
  );
}
