import { useState } from "react";
import { useToast } from "../../context/ToastContext";
import {
  useDeleteAdminReviewMutation,
  useGetAdminReviewsQuery,
} from "../../store/api";
import type { Review } from "../../types/api";
import { formatDate, getErrorMessage } from "../../utils/format";
import { type Column, DataTable } from "../ui/DataTable";
import { Pagination } from "../ui/Pagination";
import { StarRating } from "../ui/StarRating";

export function ReviewsPanel() {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetAdminReviewsQuery({ page });
  const [deleteReview] = useDeleteAdminReviewMutation();

  const handleDelete = async (review: Review) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await deleteReview(review.id).unwrap();
      showToast("Review deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const columns: Column<Review>[] = [
    {
      key: "service",
      header: "Service",
      render: (r) => <span className="font-medium">{r.service_name}</span>,
    },
    { key: "user", header: "Customer", render: (r) => r.user_name },
    {
      key: "rating",
      header: "Rating",
      render: (r) => <StarRating rating={r.rating} />,
    },
    {
      key: "text",
      header: "Comment",
      render: (r) => <p className="max-w-xs truncate">{r.text}</p>,
    },
    { key: "date", header: "Date", render: (r) => formatDate(r.created_at) },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <button
          type="button"
          onClick={() => void handleDelete(r)}
          className="text-xs text-red-600 hover:text-red-800"
        >
          Delete
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-900">Manage Reviews</h2>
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
