import {
  BuildingStorefrontIcon,
  ChartBarIcon,
  Cog6ToothIcon,
  CurrencyDollarIcon,
  QueueListIcon,
  ShoppingCartIcon,
  StarIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import { type ComponentType, useState } from "react";
import { CategoriesPanel } from "../components/admin/CategoriesPanel";
import { OrdersPanel } from "../components/admin/OrdersPanel";
import { OverviewPanel } from "../components/admin/OverviewPanel";
import { PaymentsPanel } from "../components/admin/PaymentsPanel";
import { ReviewsPanel } from "../components/admin/ReviewsPanel";
import { ServicesPanel } from "../components/admin/ServicesPanel";
import { SettingsPanel } from "../components/admin/SettingsPanel";
import { UsersPanel } from "../components/admin/UsersPanel";

type SectionId =
  | "overview"
  | "users"
  | "services"
  | "categories"
  | "orders"
  | "reviews"
  | "payments"
  | "settings";

const PANELS: Record<SectionId, ComponentType> = {
  overview: OverviewPanel,
  users: UsersPanel,
  services: ServicesPanel,
  categories: CategoriesPanel,
  orders: OrdersPanel,
  reviews: ReviewsPanel,
  payments: PaymentsPanel,
  settings: SettingsPanel,
};

const NAV_ITEMS: Array<{
  id: SectionId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview & Analytics", icon: ChartBarIcon },
  { id: "users", label: "Users", icon: UserGroupIcon },
  { id: "services", label: "Services", icon: BuildingStorefrontIcon },
  { id: "categories", label: "Categories", icon: QueueListIcon },
  { id: "orders", label: "Orders", icon: ShoppingCartIcon },
  { id: "reviews", label: "Reviews", icon: StarIcon },
  { id: "payments", label: "Payments", icon: CurrencyDollarIcon },
  { id: "settings", label: "Settings", icon: Cog6ToothIcon },
];

export default function AdminDashboardPage() {
  const [section, setSection] = useState<SectionId>("overview");
  const ActivePanel = PANELS[section];

  return (
    <div className="page-enter max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Manage platform users, catalog, orders, payments, and settings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-100 text-primary-700 border border-primary-200"
                    : "bg-white/70 text-gray-700 hover:bg-white"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-3 card">
          <ActivePanel />
        </section>
      </div>
    </div>
  );
}
