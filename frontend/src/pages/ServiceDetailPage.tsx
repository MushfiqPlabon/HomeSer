import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router";
import { z } from "zod";
import { Spinner } from "../components/ui/Spinner";
import { StarRating } from "../components/ui/StarRating";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  useAddToCartMutation,
  useCreateReviewMutation,
  useDeleteReviewMutation,
  useGetCartQuery,
  useGetServiceQuery,
  useGetServiceReviewsQuery,
  useUpdateReviewMutation,
} from "../store/api";
import type { Review } from "../types/api";
import { formatCurrency, formatDate, getErrorMessage } from "../utils/format";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  text: z
    .string()
    .trim()
    .min(5, "Review must be at least 5 characters")
    .max(2000),
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const serviceId = Number(id);
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const { data: service, isLoading } = useGetServiceQuery(id ?? "", {
    skip: !id,
  });
  const { data: reviewsPage } = useGetServiceReviewsQuery(id ?? "", {
    skip: !id,
  });
  const { data: cart } = useGetCartQuery(undefined, { skip: !isAuthenticated });

  const [addToCart, { isLoading: isAdding }] = useAddToCartMutation();
  const [createReview, { isLoading: isCreatingReview }] =
    useCreateReviewMutation();
  const [updateReview, { isLoading: isUpdatingReview }] =
    useUpdateReviewMutation();
  const [deleteReview] = useDeleteReviewMutation();

  const [qty, setQty] = useState(1);
  const [editingReview, setEditingReview] = useState<Review | null>(null);

  // O(1) cart lookup
  const cartQty = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of cart?.items ?? []) {
      map.set(item.service_id, item.quantity);
    }
    return map.get(serviceId) ?? 0;
  }, [cart, serviceId]);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, text: "" },
  });

  const currentRating = watch("rating");

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (!service) return;
    try {
      await addToCart({ service_id: service.id, quantity: qty }).unwrap();
      showToast(`Added "${service.name}" to cart`, "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleReviewSubmit = async (values: ReviewFormValues) => {
    if (!service) return;
    try {
      if (editingReview) {
        await updateReview({
          id: editingReview.id,
          serviceId: service.id,
          rating: values.rating,
          text: values.text,
        }).unwrap();
        showToast("Review updated", "success");
        setEditingReview(null);
      } else {
        await createReview({
          serviceId: service.id,
          rating: values.rating,
          text: values.text,
        }).unwrap();
        showToast("Review submitted", "success");
      }
      reset({ rating: 5, text: "" });
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDeleteReview = async (review: Review) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await deleteReview({ id: review.id, serviceId }).unwrap();
      showToast("Review deleted", "success");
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

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Service not found</h1>
        <Link to="/services" className="btn-primary mt-4">
          Back to Services
        </Link>
      </div>
    );
  }

  const reviews = reviewsPage?.results ?? [];

  return (
    <div className="page-enter max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link to="/services" className="text-sm text-primary-600 hover:underline">
        &larr; Back to Services
      </Link>

      <div className="card grid grid-cols-1 md:grid-cols-2 gap-8">
        <img
          src={service.image_url || "/images/service_cleaning.png"}
          alt={service.name}
          className="w-full h-72 object-cover rounded-xl"
        />
        <div className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-primary-600">
            {service.category.name}
          </span>
          <h1 className="text-3xl font-bold text-gray-900">{service.name}</h1>
          <div className="flex items-center gap-2">
            <StarRating rating={service.avg_rating} size="md" />
            <span className="text-sm text-gray-600">
              {service.avg_rating.toFixed(1)} ({service.review_count} reviews)
            </span>
          </div>
          <p className="text-gray-700">{service.description}</p>
          <p className="text-xs text-gray-500">
            Provided by {service.owner_name}
          </p>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(service.price)}
          </p>

          <div className="flex items-center gap-3 pt-2">
            <input
              type="number"
              min={1}
              max={99}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="input-field w-20"
              aria-label="Quantity"
            />
            <button
              type="button"
              disabled={isAdding}
              onClick={() => void handleAddToCart()}
              className="btn-primary flex-1"
            >
              {isAdding
                ? "Adding..."
                : cartQty > 0
                  ? `Add More (${cartQty} in cart)`
                  : "Add to Cart"}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <div className="card space-y-6">
        <h2 className="text-xl font-bold text-gray-900">
          Customer Reviews ({reviews.length})
        </h2>

        {isAuthenticated && (
          <form
            onSubmit={handleSubmit(handleReviewSubmit)}
            className="bg-gray-50 p-4 rounded-lg space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">
                {editingReview ? "Edit your review" : "Write a review"}
              </span>
              <StarRating
                rating={currentRating}
                size="md"
                onChange={(val) =>
                  setValue("rating", val, { shouldValidate: true })
                }
              />
            </div>
            <textarea
              rows={3}
              placeholder="Share your experience with this service..."
              {...register("text")}
              className="input-field"
            />
            {errors.text && (
              <p className="text-xs text-red-600">{errors.text.message}</p>
            )}
            <div className="flex gap-2 justify-end">
              {editingReview && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingReview(null);
                    reset({ rating: 5, text: "" });
                  }}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isCreatingReview || isUpdatingReview}
                className="btn-primary text-sm"
              >
                {editingReview ? "Update Review" : "Submit Review"}
              </button>
            </div>
          </form>
        )}

        {reviews.length === 0 ? (
          <p className="text-sm text-gray-500">
            No reviews yet. Be the first after booking!
          </p>
        ) : (
          <div className="space-y-4">
            {reviews.map((rev) => {
              const canManage = isAdmin || rev.user_id === user?.id;
              return (
                <div
                  key={rev.id}
                  className="border-b border-gray-100 pb-4 last:border-0"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">
                        {rev.user_name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StarRating rating={rev.rating} />
                        <span className="text-xs text-gray-400">
                          {formatDate(rev.created_at)}
                        </span>
                      </div>
                    </div>
                    {canManage && (
                      <div className="flex gap-3 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReview(rev);
                            reset({ rating: rev.rating, text: rev.text });
                          }}
                          className="text-primary-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(rev)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 mt-2">{rev.text}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
