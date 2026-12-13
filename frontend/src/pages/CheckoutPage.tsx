import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../context/ToastContext";
import {
  useCheckoutMutation,
  useGetCartQuery,
  useGetProfileQuery,
} from "../store/api";
import { formatCurrency, getErrorMessage } from "../utils/format";

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Full name is required"),
  customer_address: z.string().trim().min(5, "Service address is required"),
  customer_phone: z.string().trim().min(6, "Phone number is required"),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: cart, isLoading: loadingCart } = useGetCartQuery();
  const { data: profile } = useGetProfileQuery();
  const [checkout, { isLoading: isSubmitting }] = useCheckoutMutation();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customer_name: "",
      customer_address: "",
      customer_phone: "",
    },
  });

  useEffect(() => {
    if (profile) {
      const fullName =
        `${profile.user.first_name} ${profile.user.last_name}`.trim();
      reset({
        customer_name: fullName || profile.user.username,
        customer_address: profile.address || "",
        customer_phone: profile.phone || "",
      });
    }
  }, [profile, reset]);

  const onSubmit = async (values: CheckoutValues) => {
    try {
      const res = await checkout(values).unwrap();
      if (res.mock_mode) {
        navigate(`/payment-success/${res.order_id}?mock=1`);
        return;
      }
      window.location.assign(res.payment_url);
    } catch (err) {
      showToast(getErrorMessage(err, "Checkout failed"), "error");
    }
  };

  if (loadingCart) {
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
          title="Nothing to check out"
          description="Your cart is empty."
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
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Checkout</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="card lg:col-span-2 space-y-4"
        >
          <h2 className="text-lg font-bold text-gray-900">
            Service Address & Contact
          </h2>

          <div>
            <label
              htmlFor="chk-name"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Full Name
            </label>
            <input
              id="chk-name"
              {...register("customer_name")}
              className="input-field"
            />
            {errors.customer_name && (
              <p className="text-xs text-red-600 mt-1">
                {errors.customer_name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="chk-phone"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Phone Number
            </label>
            <input
              id="chk-phone"
              {...register("customer_phone")}
              className="input-field"
            />
            {errors.customer_phone && (
              <p className="text-xs text-red-600 mt-1">
                {errors.customer_phone.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="chk-address"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Service Address
            </label>
            <textarea
              id="chk-address"
              rows={3}
              {...register("customer_address")}
              className="input-field"
            />
            {errors.customer_address && (
              <p className="text-xs text-red-600 mt-1">
                {errors.customer_address.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-primary w-full py-2.5"
          >
            {isSubmitting
              ? "Processing..."
              : `Confirm & Pay ${formatCurrency(cart?.total)}`}
          </button>
        </form>

        <div className="card h-fit space-y-3">
          <h2 className="text-lg font-bold text-gray-900">Order Items</h2>
          <div className="space-y-2 text-sm">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span className="text-gray-700">
                  {item.service_name} &times; {item.quantity}
                </span>
                <span className="font-medium">
                  {formatCurrency(item.total_price)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 pt-3 space-y-1 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span>{formatCurrency(cart?.subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax</span>
              <span>{formatCurrency(cart?.tax)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-gray-900 pt-1">
              <span>Total</span>
              <span>{formatCurrency(cart?.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
