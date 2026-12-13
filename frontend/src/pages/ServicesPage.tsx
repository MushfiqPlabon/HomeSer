import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { EmptyState } from "../components/ui/EmptyState";
import { Pagination } from "../components/ui/Pagination";
import { Spinner } from "../components/ui/Spinner";
import { StarRating } from "../components/ui/StarRating";
import { useDebounce } from "../hooks/useDebounce";
import { useGetCategoriesQuery, useGetServicesQuery } from "../store/api";
import { formatCurrency } from "../utils/format";

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") ?? "",
  );
  const [categoryId, setCategoryId] = useState(
    searchParams.get("category") ?? "",
  );
  const [ordering, setOrdering] = useState(
    searchParams.get("ordering") ?? "-created_at",
  );
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch) next.set("search", debouncedSearch);
    if (categoryId) next.set("category", categoryId);
    if (ordering && ordering !== "-created_at") next.set("ordering", ordering);
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, categoryId, ordering, setSearchParams]);

  const { data: categories = [] } = useGetCategoriesQuery();
  const { data, isLoading, isFetching } = useGetServicesQuery({
    page,
    search: debouncedSearch || undefined,
    category: categoryId || undefined,
    min_price: minPrice || undefined,
    max_price: maxPrice || undefined,
    ordering,
  });

  const services = data?.results ?? [];

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Explore Services</h1>
        <p className="text-gray-600 mt-1">
          Filter by category, price, or rating.
        </p>
      </div>

      <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search services..."
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            className="input-field pl-10"
          />
        </div>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="input-field"
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min ৳"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="input-field"
          />
          <input
            type="number"
            min="0"
            placeholder="Max ৳"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="input-field"
          />
        </div>

        <select
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
          className="input-field"
          aria-label="Sort services"
        >
          <option value="-created_at">Newest</option>
          <option value="price">Price: Low to High</option>
          <option value="-price">Price: High to Low</option>
          <option value="-avg_rating">Highest Rated</option>
          <option value="name">Name (A-Z)</option>
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <Spinner size="lg" />
        </div>
      ) : services.length === 0 ? (
        <EmptyState
          title="No matching services"
          description="Try clearing your search or adjusting your price and category filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setCategoryId("");
                setMinPrice("");
                setMaxPrice("");
                setOrdering("-created_at");
                setPage(1);
              }}
              className="btn-primary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <div
            className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 ${isFetching ? "opacity-70" : ""}`}
          >
            {services.map((svc) => (
              <Link
                key={svc.id}
                to={`/services/${svc.id}`}
                className="card flex flex-col justify-between hover:shadow-xl transition-shadow"
              >
                <div>
                  <img
                    src={svc.image_url || "/images/service_cleaning.png"}
                    alt={svc.name}
                    className="w-full h-44 object-cover rounded-lg mb-4"
                  />
                  <span className="text-xs font-semibold uppercase tracking-wide text-primary-600">
                    {svc.category.name}
                  </span>
                  <h2 className="text-lg font-bold text-gray-900 mt-1">
                    {svc.name}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                    {svc.short_desc}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <StarRating rating={svc.avg_rating} />
                    <span className="text-xs text-gray-500">
                      ({svc.review_count})
                    </span>
                  </div>
                  <span className="font-bold text-gray-900">
                    {formatCurrency(svc.price)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <Pagination
            page={page}
            totalCount={data?.count ?? 0}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
