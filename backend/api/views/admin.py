from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import transaction
from django.db.models import Avg, Count, DecimalField, FloatField, Q, Sum
from django.db.models.functions import Coalesce, TruncDate
from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import filters, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order
from payments.models import Payment, PaymentLog, SiteSettings
from services.models import Review, Service, ServiceCategory

from ..filters import OrderFilter, ReviewFilter, ServiceFilter
from ..permissions import IsAdmin
from ..serializers import (
    AdminUserWriteSerializer,
    OrderSerializer,
    OrderStatusUpdateSerializer,
    PaymentActionSerializer,
    PaymentSerializer,
    ReviewSerializer,
    ServiceCategorySerializer,
    ServiceSerializer,
    SiteSettingsSerializer,
    UserSerializer,
)
from .service import _annotated_services_qs

User = get_user_model()


class AdminUserViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAdmin]
    queryset = User.objects.all().order_by("-date_joined")

    def get_serializer_class(self):
        if self.action in {"create", "update", "partial_update"}:
            return AdminUserWriteSerializer
        return UserSerializer

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            new_role = request.data.get("role")
            new_active = request.data.get("is_active")
            if new_role is not None and new_role != User.Role.ADMIN:
                return Response(
                    {"detail": "You cannot demote your own admin role."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if str(new_active).lower() in {"false", "0"}:
                return Response(
                    {"detail": "You cannot deactivate your own account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.id == request.user.id:
            return Response(
                {"detail": "You cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)


class AdminCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceCategorySerializer
    permission_classes = [IsAdmin]
    pagination_class = None

    def get_queryset(self):
        return ServiceCategory.objects.annotate(
            service_count=Count("services", distinct=True)
        ).order_by("name")


class AdminServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer
    permission_classes = [IsAdmin]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_class = ServiceFilter
    ordering_fields = ["name", "price", "created_at", "avg_rating"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return _annotated_services_qs()

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


class AdminOrderViewSet(viewsets.ModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAdmin]
    http_method_names = ["get", "patch", "head", "options"]
    filter_backends = [DjangoFilterBackend]
    filterset_class = OrderFilter

    def get_queryset(self):
        return (
            Order.objects.exclude(status=Order.Status.DRAFT)
            .select_related("user", "payment")
            .prefetch_related("items__service__category")
            .order_by("-created_at")
        )

    @extend_schema(request=OrderStatusUpdateSerializer, responses={200: OrderSerializer})
    @action(detail=True, methods=["patch"])
    def status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            order.transition_to(serializer.validated_data["status"])
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(OrderSerializer(order).data)


class AdminReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    permission_classes = [IsAdmin]
    http_method_names = ["get", "patch", "delete", "head", "options"]
    filter_backends = [DjangoFilterBackend]
    filterset_class = ReviewFilter

    def get_queryset(self):
        return Review.objects.select_related("user", "service").order_by("-created_at")


class AdminPaymentViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PaymentSerializer
    permission_classes = [IsAdmin]

    def get_queryset(self):
        return Payment.objects.select_related("order__user").order_by("-created_at")

    @extend_schema(request=PaymentActionSerializer, responses={200: PaymentSerializer})
    @action(detail=True, methods=["post"])
    @transaction.atomic
    def refund(self, request, pk=None):
        payment = self.get_object()
        serializer = PaymentActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if payment.status not in {Payment.Status.COMPLETED, Payment.Status.DISPUTED}:
            return Response(
                {"detail": f"Cannot refund payment in '{payment.status}' status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.status = Payment.Status.REFUNDED
        payment.save(update_fields=["status", "updated_at"])

        order = payment.order
        order.payment_status = Order.PaymentStatus.REFUNDED
        if order.status in {Order.Status.COMPLETED, Order.Status.DISPUTED}:
            order.status = Order.Status.REFUNDED
        order.save(update_fields=["payment_status", "status", "updated_at"])

        PaymentLog.objects.create(
            payment=payment,
            action="refund_processed",
            data={"reason": serializer.validated_data["reason"], "admin_id": request.user.id},
        )
        return Response(PaymentSerializer(payment).data)


class AdminAnalyticsView(APIView):
    permission_classes = [IsAdmin]

    @extend_schema(responses={200: OpenApiTypes.OBJECT})
    def get(self, request):
        since = timezone.now() - timedelta(days=30)

        # 3 concise SQL queries (zero row-by-row Python loops, zero pandas)
        user_stats = User.objects.aggregate(
            total_users=Count("id"),
            providers=Count("id", filter=Q(role=User.Role.PROVIDER)),
        )
        service_stats = Service.objects.aggregate(
            total_services=Count("id"),
            active_services=Count("id", filter=Q(is_active=True)),
        )
        order_stats = Order.objects.exclude(status=Order.Status.DRAFT).aggregate(
            total_orders=Count("id"),
            completed_orders=Count("id", filter=Q(status=Order.Status.COMPLETED)),
            pending_orders=Count("id", filter=Q(status=Order.Status.PENDING)),
            total_revenue=Coalesce(
                Sum("total", filter=Q(payment_status=Order.PaymentStatus.PAID), output_field=DecimalField(max_digits=12, decimal_places=2)),
                Decimal("0.00"),
            ),
        )
        review_stats = Review.objects.aggregate(
            total_reviews=Count("id"),
            avg_rating=Coalesce(Avg("rating"), 0.0, output_field=FloatField()),
        )
        rating_rows = Review.objects.values("rating").annotate(count=Count("id"))
        rating_dist = {f"{i}_star": 0 for i in range(1, 6)}
        for row in rating_rows:
            rating_dist[f"{row['rating']}_star"] = row["count"]

        daily_trend = list(
            Order.objects.filter(created_at__gte=since, payment_status=Order.PaymentStatus.PAID)
            .annotate(date=TruncDate("created_at"))
            .values("date")
            .annotate(orders=Count("id"), revenue=Sum("total"))
            .order_by("date")
        )
        for point in daily_trend:
            point["date"] = point["date"].isoformat()
            point["revenue"] = float(point["revenue"] or 0)

        return Response(
            {
                "kpis": {
                    "total_users": user_stats["total_users"],
                    "providers": user_stats["providers"],
                    "total_services": service_stats["total_services"],
                    "active_services": service_stats["active_services"],
                    "total_orders": order_stats["total_orders"],
                    "completed_orders": order_stats["completed_orders"],
                    "pending_orders": order_stats["pending_orders"],
                    "total_revenue": float(order_stats["total_revenue"]),
                    "total_reviews": review_stats["total_reviews"],
                    "avg_rating": round(float(review_stats["avg_rating"]), 2),
                },
                "rating_distribution": rating_dist,
                "daily_revenue": daily_trend,
            }
        )


class AdminSettingsView(APIView):
    permission_classes = [IsAdmin]
    serializer_class = SiteSettingsSerializer

    @extend_schema(responses={200: SiteSettingsSerializer})
    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data)

    @extend_schema(request=SiteSettingsSerializer, responses={200: SiteSettingsSerializer})
    def patch(self, request):
        settings_obj = SiteSettings.load()
        serializer = SiteSettingsSerializer(settings_obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AdminClearCacheView(APIView):
    permission_classes = [IsAdmin]

    @extend_schema(request=None, responses={200: OpenApiTypes.OBJECT})
    def post(self, request):
        cache.clear()
        return Response({"detail": "Cache cleared successfully."})


class PublicConfigView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(responses={200: SiteSettingsSerializer})
    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data)
