import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  type FetchBaseQueryError,
  fetchBaseQuery,
} from "@reduxjs/toolkit/query/react";
import type {
  AdminAnalytics,
  AuthResponse,
  Category,
  CheckoutResponse,
  Order,
  OrderStatus,
  PaginatedResponse,
  PaymentRecord,
  Review,
  Service,
  SiteSettings,
  User,
  UserProfile,
  UserRole,
} from "../types/api";
import { clearTokens, getTokens, setTokens } from "../utils/authStorage";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  prepareHeaders: (headers) => {
    const { access } = getTokens();
    if (access) {
      headers.set("Authorization", `Bearer ${access}`);
    }
    return headers;
  },
});

const AUTH_SKIP_REFRESH_PATHS = new Set([
  "/auth/login/",
  "/auth/register/",
  "/auth/token/refresh/",
]);

let refreshPromise: Promise<string | null> | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setOnUnauthorized(cb: (() => void) | null): void {
  onUnauthorizedCallback = cb;
}

async function performTokenRefresh(
  apiArg: Parameters<BaseQueryFn>[1],
  extraOptions: Parameters<BaseQueryFn>[2],
): Promise<string | null> {
  const { refresh } = getTokens();
  if (!refresh) return null;

  const refreshResult = await rawBaseQuery(
    {
      url: "/auth/token/refresh/",
      method: "POST",
      body: { refresh },
    },
    apiArg,
    extraOptions,
  );

  const data = refreshResult.data as
    | { access?: string; refresh?: string }
    | undefined;
  if (data?.access) {
    setTokens({ access: data.access, refresh: data.refresh ?? refresh });
    return data.access;
  }

  clearTokens();
  onUnauthorizedCallback?.();
  return null;
}

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, apiArg, extraOptions) => {
  let result = await rawBaseQuery(args, apiArg, extraOptions);

  const url = typeof args === "string" ? args : args.url;
  if (result.error?.status === 401 && !AUTH_SKIP_REFRESH_PATHS.has(url)) {
    if (!refreshPromise) {
      refreshPromise = performTokenRefresh(apiArg, extraOptions).finally(() => {
        refreshPromise = null;
      });
    }

    const newAccess = await refreshPromise;
    if (newAccess) {
      result = await rawBaseQuery(args, apiArg, extraOptions);
    }
  }

  return result;
};

export interface ServicesQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  category?: number | string;
  min_price?: string;
  max_price?: string;
  ordering?: string;
}

export const api = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Profile",
    "Category",
    "Service",
    "ProviderService",
    "Review",
    "Cart",
    "Order",
    "Payment",
    "User",
    "Analytics",
    "Settings",
  ],
  endpoints: (builder) => ({
    // Auth & Profile
    login: builder.mutation<
      AuthResponse,
      { username: string; password: string }
    >({
      query: (body) => ({ url: "/auth/login/", method: "POST", body }),
    }),
    register: builder.mutation<
      AuthResponse,
      {
        username: string;
        email: string;
        password: string;
        password_confirm: string;
        first_name: string;
        last_name: string;
        role?: "customer" | "provider";
      }
    >({
      query: (body) => ({ url: "/auth/register/", method: "POST", body }),
    }),
    logout: builder.mutation<{ detail: string }, { refresh: string }>({
      query: (body) => ({ url: "/auth/logout/", method: "POST", body }),
    }),
    getProfile: builder.query<UserProfile, void>({
      query: () => "/profile/",
      providesTags: ["Profile"],
    }),
    updateProfile: builder.mutation<
      UserProfile,
      Partial<
        Pick<
          UserProfile,
          "first_name" | "last_name" | "bio" | "phone" | "address"
        >
      >
    >({
      query: (body) => ({ url: "/profile/", method: "PATCH", body }),
      invalidatesTags: ["Profile"],
    }),
    changePassword: builder.mutation<
      { detail: string },
      {
        current_password: string;
        new_password: string;
        confirm_password: string;
      }
    >({
      query: (body) => ({
        url: "/auth/change-password/",
        method: "POST",
        body,
      }),
    }),
    requestPasswordReset: builder.mutation<
      { detail: string },
      { email: string }
    >({
      query: (body) => ({ url: "/auth/password-reset/", method: "POST", body }),
    }),
    validateResetToken: builder.mutation<
      { valid: boolean; email?: string },
      { uidb64: string; token: string }
    >({
      query: (body) => ({
        url: "/auth/password-reset/validate/",
        method: "POST",
        body,
      }),
    }),
    confirmPasswordReset: builder.mutation<
      { detail: string },
      {
        uidb64: string;
        token: string;
        new_password: string;
        confirm_password: string;
      }
    >({
      query: (body) => ({
        url: "/auth/password-reset/confirm/",
        method: "POST",
        body,
      }),
    }),

    // Public Catalog
    getCategories: builder.query<Category[], void>({
      query: () => "/categories/",
      providesTags: ["Category"],
    }),
    getServices: builder.query<
      PaginatedResponse<Service>,
      ServicesQueryParams | undefined
    >({
      query: (params) => ({ url: "/services/", params: params ?? undefined }),
      providesTags: ["Service"],
    }),
    getService: builder.query<Service, number | string>({
      query: (id) => `/services/${id}/`,
      providesTags: (_res, _err, id) => [{ type: "Service", id }],
    }),

    // Provider Services
    getProviderServices: builder.query<PaginatedResponse<Service>, void>({
      query: () => "/provider/services/",
      providesTags: ["ProviderService"],
    }),
    getProviderService: builder.query<Service, number | string>({
      query: (id) => `/provider/services/${id}/`,
      providesTags: (_res, _err, id) => [{ type: "ProviderService", id }],
    }),
    createProviderService: builder.mutation<
      Service,
      FormData | Record<string, unknown>
    >({
      query: (body) => ({ url: "/provider/services/", method: "POST", body }),
      invalidatesTags: ["ProviderService", "Service", "Category"],
    }),
    updateProviderService: builder.mutation<
      Service,
      { id: number | string; body: FormData | Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/provider/services/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_res, _err, { id }) => [
        "ProviderService",
        "Service",
        { type: "ProviderService", id },
        { type: "Service", id },
      ],
    }),
    deleteProviderService: builder.mutation<void, number>({
      query: (id) => ({ url: `/provider/services/${id}/`, method: "DELETE" }),
      invalidatesTags: ["ProviderService", "Service", "Category"],
    }),

    // Reviews
    getServiceReviews: builder.query<
      PaginatedResponse<Review>,
      number | string
    >({
      query: (serviceId) => `/services/${serviceId}/reviews/`,
      providesTags: (_res, _err, serviceId) => [
        { type: "Review", id: serviceId },
      ],
    }),
    getMyReviews: builder.query<PaginatedResponse<Review>, void>({
      query: () => "/reviews/mine/",
      providesTags: ["Review"],
    }),
    createReview: builder.mutation<
      Review,
      { serviceId: number | string; rating: number; text: string }
    >({
      query: ({ serviceId, ...body }) => ({
        url: `/services/${serviceId}/reviews/`,
        method: "POST",
        body,
      }),
      invalidatesTags: (_res, _err, { serviceId }) => [
        { type: "Review", id: serviceId },
        { type: "Service", id: serviceId },
        "Review",
        "Service",
      ],
    }),
    updateReview: builder.mutation<
      Review,
      {
        id: number;
        serviceId?: number | string;
        rating?: number;
        text?: string;
      }
    >({
      query: ({ id, serviceId: _sid, ...body }) => ({
        url: `/reviews/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: (_res, _err, { serviceId }) => [
        "Review",
        "Service",
        ...(serviceId
          ? [
              { type: "Review" as const, id: serviceId },
              { type: "Service" as const, id: serviceId },
            ]
          : []),
      ],
    }),
    deleteReview: builder.mutation<
      void,
      { id: number; serviceId?: number | string }
    >({
      query: ({ id }) => ({ url: `/reviews/${id}/`, method: "DELETE" }),
      invalidatesTags: (_res, _err, { serviceId }) => [
        "Review",
        "Service",
        ...(serviceId
          ? [
              { type: "Review" as const, id: serviceId },
              { type: "Service" as const, id: serviceId },
            ]
          : []),
      ],
    }),

    // Cart & Checkout
    getCart: builder.query<Order, void>({
      query: () => "/cart/",
      providesTags: ["Cart"],
    }),
    addToCart: builder.mutation<
      Order,
      { service_id: number; quantity?: number }
    >({
      query: (body) => ({ url: "/cart/items/", method: "POST", body }),
      invalidatesTags: ["Cart"],
    }),
    updateCartItem: builder.mutation<
      Order,
      { service_id: number; quantity: number }
    >({
      query: ({ service_id, quantity }) => ({
        url: `/cart/items/${service_id}/`,
        method: "PATCH",
        body: { quantity },
      }),
      invalidatesTags: ["Cart"],
    }),
    removeFromCart: builder.mutation<Order, number>({
      query: (serviceId) => ({
        url: `/cart/items/${serviceId}/`,
        method: "DELETE",
      }),
      invalidatesTags: ["Cart"],
    }),
    checkout: builder.mutation<
      CheckoutResponse,
      {
        customer_name: string;
        customer_address: string;
        customer_phone: string;
      }
    >({
      query: (body) => ({ url: "/checkout/", method: "POST", body }),
      invalidatesTags: ["Cart", "Order"],
    }),

    // Orders & Payments
    getMyOrders: builder.query<
      PaginatedResponse<Order>,
      { page?: number; status?: string } | undefined
    >({
      query: (params) => ({ url: "/orders/", params: params ?? undefined }),
      providesTags: ["Order"],
    }),
    getOrder: builder.query<Order, number | string>({
      query: (id) => `/orders/${id}/`,
      providesTags: (_res, _err, id) => [{ type: "Order", id }],
    }),
    cancelOrder: builder.mutation<Order, number>({
      query: (id) => ({ url: `/orders/${id}/cancel/`, method: "POST" }),
      invalidatesTags: (_res, _err, id) => ["Order", { type: "Order", id }],
    }),
    completeMockPayment: builder.mutation<Order, number | string>({
      query: (orderId) => ({
        url: `/payments/mock-complete/${orderId}/`,
        method: "POST",
      }),
      invalidatesTags: ["Order", "Payment", "Analytics"],
    }),
    disputePayment: builder.mutation<
      { detail: string },
      { paymentId: number; reason: string }
    >({
      query: ({ paymentId, reason }) => ({
        url: `/payments/${paymentId}/dispute/`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: ["Order", "Payment"],
    }),

    // Public Config
    getPublicConfig: builder.query<SiteSettings, void>({
      query: () => "/config/",
      providesTags: ["Settings"],
    }),

    // Admin
    getAdminAnalytics: builder.query<AdminAnalytics, void>({
      query: () => "/admin/analytics/",
      providesTags: ["Analytics"],
    }),
    getAdminUsers: builder.query<
      PaginatedResponse<User>,
      { page?: number } | undefined
    >({
      query: (params) => ({
        url: "/admin/users/",
        params: params ?? undefined,
      }),
      providesTags: ["User"],
    }),
    createAdminUser: builder.mutation<
      User,
      {
        username: string;
        email: string;
        first_name: string;
        last_name: string;
        role: UserRole;
        password: string;
      }
    >({
      query: (body) => ({ url: "/admin/users/", method: "POST", body }),
      invalidatesTags: ["User", "Analytics"],
    }),
    updateAdminUser: builder.mutation<
      User,
      {
        id: number;
        data: Partial<
          Pick<User, "first_name" | "last_name" | "role" | "is_active">
        >;
      }
    >({
      query: ({ id, data }) => ({
        url: `/admin/users/${id}/`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["User", "Analytics"],
    }),
    deleteAdminUser: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/users/${id}/`, method: "DELETE" }),
      invalidatesTags: ["User", "Analytics"],
    }),

    getAdminCategories: builder.query<Category[], void>({
      query: () => "/admin/categories/",
      providesTags: ["Category"],
    }),
    createAdminCategory: builder.mutation<
      Category,
      { name: string; description: string }
    >({
      query: (body) => ({ url: "/admin/categories/", method: "POST", body }),
      invalidatesTags: ["Category"],
    }),
    updateAdminCategory: builder.mutation<
      Category,
      { id: number; data: Partial<{ name: string; description: string }> }
    >({
      query: ({ id, data }) => ({
        url: `/admin/categories/${id}/`,
        method: "PATCH",
        body: data,
      }),
      invalidatesTags: ["Category"],
    }),
    deleteAdminCategory: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/categories/${id}/`, method: "DELETE" }),
      invalidatesTags: ["Category"],
    }),

    getAdminServices: builder.query<
      PaginatedResponse<Service>,
      ServicesQueryParams | undefined
    >({
      query: (params) => ({
        url: "/admin/services/",
        params: params ?? undefined,
      }),
      providesTags: ["Service"],
    }),
    createAdminService: builder.mutation<
      Service,
      FormData | Record<string, unknown>
    >({
      query: (body) => ({ url: "/admin/services/", method: "POST", body }),
      invalidatesTags: ["Service", "Category", "Analytics"],
    }),
    updateAdminService: builder.mutation<
      Service,
      { id: number; body: FormData | Record<string, unknown> }
    >({
      query: ({ id, body }) => ({
        url: `/admin/services/${id}/`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Service", "Category", "Analytics"],
    }),
    deleteAdminService: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/services/${id}/`, method: "DELETE" }),
      invalidatesTags: ["Service", "Category", "Analytics"],
    }),

    getAdminOrders: builder.query<
      PaginatedResponse<Order>,
      { page?: number; status?: string } | undefined
    >({
      query: (params) => ({
        url: "/admin/orders/",
        params: params ?? undefined,
      }),
      providesTags: ["Order"],
    }),
    updateAdminOrderStatus: builder.mutation<
      Order,
      { id: number; status: OrderStatus }
    >({
      query: ({ id, status }) => ({
        url: `/admin/orders/${id}/status/`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: ["Order", "Analytics"],
    }),

    getAdminReviews: builder.query<
      PaginatedResponse<Review>,
      { page?: number } | undefined
    >({
      query: (params) => ({
        url: "/admin/reviews/",
        params: params ?? undefined,
      }),
      providesTags: ["Review"],
    }),
    deleteAdminReview: builder.mutation<void, number>({
      query: (id) => ({ url: `/admin/reviews/${id}/`, method: "DELETE" }),
      invalidatesTags: ["Review", "Service", "Analytics"],
    }),

    getAdminPayments: builder.query<
      PaginatedResponse<PaymentRecord>,
      { page?: number } | undefined
    >({
      query: (params) => ({
        url: "/admin/payments/",
        params: params ?? undefined,
      }),
      providesTags: ["Payment"],
    }),
    refundPayment: builder.mutation<
      PaymentRecord,
      { id: number; reason?: string }
    >({
      query: ({ id, reason = "" }) => ({
        url: `/admin/payments/${id}/refund/`,
        method: "POST",
        body: { reason },
      }),
      invalidatesTags: ["Payment", "Order", "Analytics"],
    }),

    getAdminSettings: builder.query<SiteSettings, void>({
      query: () => "/admin/settings/",
      providesTags: ["Settings"],
    }),
    updateAdminSettings: builder.mutation<SiteSettings, Partial<SiteSettings>>({
      query: (body) => ({ url: "/admin/settings/", method: "PATCH", body }),
      invalidatesTags: ["Settings"],
    }),
    clearAdminCache: builder.mutation<{ detail: string }, void>({
      query: () => ({ url: "/admin/cache/clear/", method: "POST" }),
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useRequestPasswordResetMutation,
  useValidateResetTokenMutation,
  useConfirmPasswordResetMutation,
  useGetCategoriesQuery,
  useGetServicesQuery,
  useGetServiceQuery,
  useGetProviderServicesQuery,
  useGetProviderServiceQuery,
  useCreateProviderServiceMutation,
  useUpdateProviderServiceMutation,
  useDeleteProviderServiceMutation,
  useGetServiceReviewsQuery,
  useGetMyReviewsQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
  useCheckoutMutation,
  useGetMyOrdersQuery,
  useGetOrderQuery,
  useCancelOrderMutation,
  useCompleteMockPaymentMutation,
  useDisputePaymentMutation,
  useGetPublicConfigQuery,
  useGetAdminAnalyticsQuery,
  useGetAdminUsersQuery,
  useCreateAdminUserMutation,
  useUpdateAdminUserMutation,
  useDeleteAdminUserMutation,
  useGetAdminCategoriesQuery,
  useCreateAdminCategoryMutation,
  useUpdateAdminCategoryMutation,
  useDeleteAdminCategoryMutation,
  useGetAdminServicesQuery,
  useCreateAdminServiceMutation,
  useUpdateAdminServiceMutation,
  useDeleteAdminServiceMutation,
  useGetAdminOrdersQuery,
  useUpdateAdminOrderStatusMutation,
  useGetAdminReviewsQuery,
  useDeleteAdminReviewMutation,
  useGetAdminPaymentsQuery,
  useRefundPaymentMutation,
  useGetAdminSettingsQuery,
  useUpdateAdminSettingsMutation,
  useClearAdminCacheMutation,
} = api;
