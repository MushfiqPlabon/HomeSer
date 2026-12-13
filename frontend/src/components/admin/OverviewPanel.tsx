import { useGetAdminAnalyticsQuery } from "../../store/api";
import { formatCurrency } from "../../utils/format";
import { Spinner } from "../ui/Spinner";

export function OverviewPanel() {
  const { data, isLoading, isError } = useGetAdminAnalyticsQuery();

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="text-sm text-red-600">Failed to load platform analytics.</p>
    );
  }

  const cards = [
    {
      label: "Total Users",
      value: String(data.kpis.total_users),
      sub: `${data.kpis.providers} providers`,
    },
    {
      label: "Active Services",
      value: String(data.kpis.active_services),
      sub: `${data.kpis.total_services} total`,
    },
    {
      label: "Total Orders",
      value: String(data.kpis.total_orders),
      sub: `${data.kpis.completed_orders} completed`,
    },
    {
      label: "Paid Revenue",
      value: formatCurrency(data.kpis.total_revenue),
      sub: `${data.kpis.avg_rating} avg rating`,
    },
  ];

  const maxRatingCount = Math.max(
    1,
    ...Object.values(data.rating_distribution),
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-gray-200 bg-white p-4"
          >
            <p className="text-xs font-medium text-gray-500 uppercase">
              {c.label}
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">{c.value}</p>
            <p className="mt-1 text-xs text-gray-500">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="font-semibold text-gray-900 mb-4">
            Rating Distribution ({data.kpis.total_reviews} reviews)
          </h3>
          <div className="space-y-2.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = data.rating_distribution[`${star}_star`] ?? 0;
              const pct = Math.round((count / maxRatingCount) * 100);
              return (
                <div key={star} className="flex items-center gap-3 text-sm">
                  <span className="w-12 text-gray-700">{star} star</span>
                  <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-gray-600">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="font-semibold text-gray-900 mb-4">
            Recent Daily Revenue (Last 30 Days)
          </h3>
          {data.daily_revenue.length === 0 ? (
            <p className="text-sm text-gray-500">
              No paid orders in the last 30 days.
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto text-sm">
              {data.daily_revenue.map((pt) => (
                <div
                  key={pt.date}
                  className="flex items-center justify-between py-1 border-b border-gray-100"
                >
                  <span className="text-gray-600">{pt.date}</span>
                  <span className="text-gray-700">{pt.orders} order(s)</span>
                  <span className="font-semibold text-gray-900">
                    {formatCurrency(pt.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
