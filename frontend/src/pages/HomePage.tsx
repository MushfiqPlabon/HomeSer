import {
  ArrowRightIcon,
  CheckBadgeIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { Link } from "react-router";
import { Spinner } from "../components/ui/Spinner";
import { StarRating } from "../components/ui/StarRating";
import { useGetCategoriesQuery, useGetServicesQuery } from "../store/api";
import { formatCurrency } from "../utils/format";

export default function HomePage() {
  const { data: categories = [], isLoading: loadingCats } =
    useGetCategoriesQuery();
  const { data: servicesPage, isLoading: loadingServices } =
    useGetServicesQuery({
      page: 1,
      page_size: 6,
      ordering: "-avg_rating",
    });
  const featuredServices = servicesPage?.results ?? [];

  return (
    <div className="page-enter">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-r from-primary-600/10 via-indigo-500/10 to-purple-500/10 border-b border-white/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold">
              <SparklesIcon className="h-4 w-4" />
              Trusted Home Care Professionals
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">
              Book verified household services in minutes.
            </h1>
            <p className="text-lg text-gray-600 max-w-xl">
              From deep cleaning and AC servicing to plumbing and electrical
              repairs—transparent pricing, verified providers, and instant
              booking.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/services" className="btn-primary px-6 py-3">
                Browse Services
                <ArrowRightIcon className="h-4 w-4 ml-2" />
              </Link>
              <Link to="/register" className="btn-secondary px-6 py-3">
                Become a Provider
              </Link>
            </div>
            <div className="flex items-center gap-6 pt-2 text-sm text-gray-600">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheckIcon className="h-5 w-5 text-primary-600" />
                Verified Experts
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckBadgeIcon className="h-5 w-5 text-primary-600" />
                Upfront Pricing
              </span>
            </div>
          </div>
          <div className="hidden lg:block">
            <img
              src="/images/hero_background.png"
              alt="HomeSer professional home services"
              className="rounded-2xl shadow-2xl object-cover w-full h-96"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Service Categories
          </h2>
          <Link
            to="/services"
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            View all services &rarr;
          </Link>
        </div>
        {loadingCats ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/services?category=${cat.id}`}
                className="card p-4 text-center hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <h3 className="font-semibold text-gray-900">{cat.name}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {cat.service_count} service(s)
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Featured Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Top Rated Services
        </h2>
        {loadingServices ? (
          <div className="flex justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredServices.map((svc) => (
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
                  <h3 className="text-lg font-bold text-gray-900 mt-1">
                    {svc.name}
                  </h3>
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
        )}
      </section>
    </div>
  );
}
