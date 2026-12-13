import {
  ClipboardDocumentListIcon,
  StarIcon,
  UserIcon,
  WrenchScrewdriverIcon,
} from "@heroicons/react/24/outline";
import { type ComponentType, useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { EmptyState } from "../components/ui/EmptyState";
import { Spinner } from "../components/ui/Spinner";
import { StarRating } from "../components/ui/StarRating";
import { StatusBadge } from "../components/ui/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  useDeleteProviderServiceMutation,
  useGetMyOrdersQuery,
  useGetMyReviewsQuery,
  useGetProviderServicesQuery,
} from "../store/api";
import { formatCurrency, formatDate, getErrorMessage } from "../utils/format";

type TabId = "orders" | "reviews" | "profile" | "services";

export default function DashboardPage() {
  const { user, isProvider } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedTab = (searchParams.get("tab") as TabId | null) ?? "orders";
  const activeTab: TabId =
    requestedTab === "services" && !isProvider ? "orders" : requestedTab;

  const tabs: Array<{
    id: TabId;
    label: string;
    icon: ComponentType<{ className?: string }>;
  }> = useMemo(() => {
    const base: Array<{
      id: TabId;
      label: string;
      icon: ComponentType<{ className?: string }>;
    }> = [
      { id: "orders", label: "My Orders", icon: ClipboardDocumentListIcon },
      { id: "reviews", label: "My Reviews", icon: StarIcon },
      { id: "profile", label: "Profile", icon: UserIcon },
    ];
    if (isProvider) {
      base.push({
        id: "services",
        label: "My Services",
        icon: WrenchScrewdriverIcon,
      });
    }
    return base;
  }, [isProvider]);

  const { data: ordersPage, isLoading: loadingOrders } = useGetMyOrdersQuery(
    { page: 1 },
    { skip: activeTab !== "orders" },
  );
  const { data: reviewsPage, isLoading: loadingReviews } = useGetMyReviewsQuery(
    undefined,
    {
      skip: activeTab !== "reviews",
    },
  );
  const { data: providerServicesPage, isLoading: loadingServices } =
    useGetProviderServicesQuery(undefined, {
      skip: activeTab !== "services" || !isProvider,
    });
  const [deleteProviderService] = useDeleteProviderServiceMutation();

  const handleDeleteService = async (id: number, name: string) => {
    if (!window.confirm(`Delete "${name}"?`)) return;
    try {
      await deleteProviderService(id).unwrap();
      showToast("Service deleted", "success");
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.first_name || user?.username}
        </h1>
        <p className="text-gray-600 mt-1">
          Manage your orders, reviews, and profile.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="space-y-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSearchParams({ tab: tab.id })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-100 text-primary-700 border border-primary-200"
                    : "bg-white/70 text-gray-700 hover:bg-white"
                }`}
              >
                <Icon className="h-5 w-5" />
                {tab.label}
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-3 card">
          {activeTab === "orders" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">
                  Recent Orders
                </h2>
                <Link
                  to="/dashboard/orders"
                  className="text-sm font-medium text-primary-600 hover:underline"
                >
                  View All Orders
                </Link>
              </div>
              {loadingOrders ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : (ordersPage?.results ?? []).length === 0 ? (
                <EmptyState
                  title="No orders yet"
                  description="Your booked services will appear here."
                  action={
                    <Link to="/services" className="btn-primary">
                      Browse Services
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {(ordersPage?.results ?? []).slice(0, 5).map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-gray-200 rounded-lg"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {order.order_id}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(order.created_at)} &middot;{" "}
                          {order.total_items} item(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={order.status} />
                        <span className="font-semibold text-gray-900">
                          {formatCurrency(order.total)}
                        </span>
                        <Link
                          to={`/dashboard/orders/${order.id}`}
                          className="text-sm text-primary-600 font-medium hover:underline"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "reviews" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">My Reviews</h2>
                <Link
                  to="/dashboard/reviews"
                  className="text-sm font-medium text-primary-600 hover:underline"
                >
                  Manage Reviews
                </Link>
              </div>
              {loadingReviews ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : (reviewsPage?.results ?? []).length === 0 ? (
                <EmptyState
                  title="No reviews yet"
                  description="After booking a service, you can leave a rating and review."
                />
              ) : (
                <div className="space-y-3">
                  {(reviewsPage?.results ?? []).slice(0, 5).map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 border border-gray-200 rounded-lg space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          to={`/services/${rev.service_id}`}
                          className="font-semibold text-gray-900 hover:underline"
                        >
                          {rev.service_name}
                        </Link>
                        <StarRating rating={rev.rating} />
                      </div>
                      <p className="text-sm text-gray-600">{rev.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">
                  Account Profile
                </h2>
                <Link to="/dashboard/profile" className="btn-primary text-sm">
                  Edit Profile &amp; Security
                </Link>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <dt className="text-gray-500">Full Name</dt>
                  <dd className="font-medium text-gray-900">
                    {user?.first_name} {user?.last_name}
                  </dd>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <dt className="text-gray-500">Username</dt>
                  <dd className="font-medium text-gray-900">
                    {user?.username}
                  </dd>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <dt className="text-gray-500">Email</dt>
                  <dd className="font-medium text-gray-900">{user?.email}</dd>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <dt className="text-gray-500">Role</dt>
                  <dd className="font-medium text-gray-900 capitalize">
                    {user?.role}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {activeTab === "services" && isProvider && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">My Services</h2>
                <Link
                  to="/dashboard/services/new"
                  className="btn-primary text-sm"
                >
                  Add New Service
                </Link>
              </div>
              {loadingServices ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : (providerServicesPage?.results ?? []).length === 0 ? (
                <EmptyState
                  title="No services listed"
                  description="Create your first service listing to start receiving bookings."
                  action={
                    <Link to="/dashboard/services/new" className="btn-primary">
                      Create Service
                    </Link>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(providerServicesPage?.results ?? []).map((svc) => (
                    <div
                      key={svc.id}
                      className="border border-gray-200 rounded-lg p-4 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {svc.name}
                        </h3>
                        <span className="font-bold text-sm">
                          {formatCurrency(svc.price)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {svc.short_desc}
                      </p>
                      <div className="flex gap-4 pt-2 text-xs font-medium">
                        <Link
                          to={`/dashboard/services/${svc.id}/edit`}
                          className="text-primary-600 hover:underline"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            void handleDeleteService(svc.id, svc.name)
                          }
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
