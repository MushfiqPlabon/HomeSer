import { useState } from "react";
import { Link } from "react-router";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { StarRating } from "../components/ui/StarRating";
import { useToast } from "../context/ToastContext";
import {
  useDeleteReviewMutation,
  useGetMyReviewsQuery,
  useUpdateReviewMutation,
} from "../store/api";
import type { Review } from "../types/api";
import { formatDate, getErrorMessage } from "../utils/format";

export default function ReviewsPage() {
  const { showToast } = useToast();
  const { data, isLoading } = useGetMyReviewsQuery();
  const [updateReview] = useUpdateReviewMutation();
  const [deleteReview] = useDeleteReviewMutation();

  const [editing, setEditing] = useState<Review | null>(null);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");

  const reviews = data?.results ?? [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await updateReview({
        id: editing.id,
        serviceId: editing.service_id,
        rating,
        text,
      }).unwrap();
      setEditing(null);
      showToast("Review updated", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async (rev: Review) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await deleteReview({ id: rev.id, serviceId: rev.service_id }).unwrap();
      showToast("Review deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="page-enter max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <Link
          to="/dashboard"
          className="text-sm text-primary-600 hover:underline"
        >
          &larr; Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-1">My Reviews</h1>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          description="Book a service to share your feedback."
          action={
            <Link to="/services" className="btn-primary">
              Browse Services
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div key={rev.id} className="card space-y-3">
              {editing?.id === rev.id ? (
                <form onSubmit={handleSave} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-900">
                      {rev.service_name}
                    </span>
                    <StarRating
                      rating={rating}
                      size="md"
                      onChange={setRating}
                    />
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="input-field"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className="btn-secondary text-sm"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary text-sm">
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <Link
                        to={`/services/${rev.service_id}`}
                        className="font-bold text-gray-900 hover:underline"
                      >
                        {rev.service_name}
                      </Link>
                      <p className="text-xs text-gray-400">
                        {formatDate(rev.created_at)}
                      </p>
                    </div>
                    <StarRating rating={rev.rating} />
                  </div>
                  <p className="text-sm text-gray-700">{rev.text}</p>
                  <div className="flex gap-4 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(rev);
                        setRating(rev.rating);
                        setText(rev.text);
                      }}
                      className="text-primary-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(rev)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
