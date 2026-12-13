from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AdminAnalyticsView,
    AdminCategoryViewSet,
    AdminClearCacheView,
    AdminOrderViewSet,
    AdminPaymentViewSet,
    AdminReviewViewSet,
    AdminServiceViewSet,
    AdminSettingsView,
    AdminUserViewSet,
    CartItemDetailView,
    CartItemsView,
    CartView,
    CategoryViewSet,
    ChangePasswordView,
    CheckoutView,
    LoginView,
    LogoutView,
    MyReviewsListView,
    OrderViewSet,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    PasswordResetValidateView,
    PaymentCallbackView,
    PaymentDisputeView,
    PaymentIPNView,
    PaymentMockCompleteView,
    ProfileView,
    ProviderServiceViewSet,
    PublicConfigView,
    RegisterView,
    ReviewDetailView,
    ServiceReviewListCreateView,
    ServiceViewSet,
    TokenRefreshView,
)

router = DefaultRouter()
router.register(r"categories", CategoryViewSet, basename="category")
router.register(r"services", ServiceViewSet, basename="service")
router.register(r"orders", OrderViewSet, basename="order")
router.register(r"provider/services", ProviderServiceViewSet, basename="provider-service")
router.register(r"admin/users", AdminUserViewSet, basename="admin-user")
router.register(r"admin/categories", AdminCategoryViewSet, basename="admin-category")
router.register(r"admin/services", AdminServiceViewSet, basename="admin-service")
router.register(r"admin/orders", AdminOrderViewSet, basename="admin-order")
router.register(r"admin/reviews", AdminReviewViewSet, basename="admin-review")
router.register(r"admin/payments", AdminPaymentViewSet, basename="admin-payment")

urlpatterns = [
    path("", include(router.urls)),
    # Auth & Profile
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="auth-token-refresh"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path("auth/password-reset/", PasswordResetRequestView.as_view(), name="password-reset"),
    path("auth/password-reset/validate/", PasswordResetValidateView.as_view(), name="password-reset-validate"),
    path("auth/password-reset/confirm/", PasswordResetConfirmView.as_view(), name="password-reset-confirm"),
    path("profile/", ProfileView.as_view(), name="profile"),
    # Reviews
    path("services/<int:service_id>/reviews/", ServiceReviewListCreateView.as_view(), name="service-reviews"),
    path("reviews/mine/", MyReviewsListView.as_view(), name="my-reviews"),
    path("reviews/<int:pk>/", ReviewDetailView.as_view(), name="review-detail"),
    # Cart & Checkout
    path("cart/", CartView.as_view(), name="cart"),
    path("cart/items/", CartItemsView.as_view(), name="cart-items"),
    path("cart/items/<int:service_id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("checkout/", CheckoutView.as_view(), name="checkout"),
    # Payments
    path("payments/mock-complete/<int:order_id>/", PaymentMockCompleteView.as_view(), name="payment-mock-complete"),
    path("payments/callback/<str:outcome>/", PaymentCallbackView.as_view(), name="payment-callback"),
    path("payments/ipn/", PaymentIPNView.as_view(), name="payment-ipn"),
    path("payments/<int:payment_id>/dispute/", PaymentDisputeView.as_view(), name="payment-dispute"),
    # Admin extras & Config
    path("admin/analytics/", AdminAnalyticsView.as_view(), name="admin-analytics"),
    path("admin/settings/", AdminSettingsView.as_view(), name="admin-settings"),
    path("admin/cache/clear/", AdminClearCacheView.as_view(), name="admin-clear-cache"),
    path("config/", PublicConfigView.as_view(), name="public-config"),
]
