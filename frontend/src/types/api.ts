export type UserRole = "customer" | "provider" | "admin";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  is_active: boolean;
  date_joined: string;
}

export interface AuthTokens {
  access: string | null;
  refresh: string | null;
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

export interface UserProfile {
  user: User;
  first_name: string;
  last_name: string;
  bio: string;
  phone: string;
  address: string;
  avatar_url: string | null;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  service_count: number;
  created_at: string;
}

export interface Service {
  id: number;
  slug: string;
  name: string;
  category: Category;
  owner_id: number;
  owner_name: string;
  short_desc: string;
  description: string;
  price: string;
  image_url: string | null;
  avg_rating: number;
  review_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: number;
  service_id: number;
  service_name: string;
  user_id: number;
  user_name: string;
  rating: number;
  text: string;
  created_at: string;
  updated_at: string;
}

export type OrderStatus =
  | "draft"
  | "pending"
  | "confirmed"
  | "processing"
  | "completed"
  | "cancelled"
  | "refunded"
  | "disputed";

export type PaymentStatus =
  "unpaid" | "pending" | "paid" | "failed" | "refunded" | "disputed";

export interface OrderItem {
  id: number;
  service_id: number;
  service_name: string;
  service_image: string | null;
  quantity: number;
  unit_price: string;
  total_price: string;
}

export interface PaymentSummary {
  id: number;
  transaction_id: string;
  amount: string;
  currency: string;
  status: string;
  created_at: string;
}

export interface Order {
  id: number | null;
  order_id: string | null;
  user_id: number;
  user_email: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  customer_name: string;
  customer_address: string;
  customer_phone: string;
  subtotal: string;
  tax: string;
  total: string;
  total_items: number;
  items: OrderItem[];
  payment: PaymentSummary | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface CheckoutResponse {
  order_id: number;
  order_number: string;
  payment_url: string;
  total: string;
  mock_mode: boolean;
}

export interface PaymentRecord {
  id: number;
  order_pk: number;
  order_number: string;
  user_email: string;
  transaction_id: string;
  amount: string;
  currency: string;
  status: string;
  card_type: string;
  created_at: string;
  updated_at: string;
}

export interface SiteSettings {
  site_name: string;
  site_description: string;
  contact_email: string;
  currency: string;
  tax_rate: string;
  maintenance_mode: boolean;
  updated_at: string;
}

export interface AdminAnalytics {
  kpis: {
    total_users: number;
    providers: number;
    total_services: number;
    active_services: number;
    total_orders: number;
    completed_orders: number;
    pending_orders: number;
    total_revenue: number;
    total_reviews: number;
    avg_rating: number;
  };
  rating_distribution: Record<string, number>;
  daily_revenue: Array<{
    date: string;
    orders: number;
    revenue: number;
  }>;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface ApiErrorBody {
  code?: string;
  message?: string;
  detail?: string;
  details?: Record<string, unknown>;
}
