from django.db.models import Avg, Count, FloatField, Q
from django.db.models.functions import Coalesce
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, permissions, viewsets

from services.models import Service, ServiceCategory

from ..filters import ServiceFilter
from ..permissions import IsProviderOrAdmin
from ..serializers import ServiceCategorySerializer, ServiceSerializer


def _annotated_services_qs():
    return (
        Service.objects.select_related("category", "owner")
        .annotate(
            avg_rating=Coalesce(Avg("reviews__rating"), 0.0, output_field=FloatField()),
            review_count=Count("reviews", distinct=True),
        )
    )


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ServiceCategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return ServiceCategory.objects.annotate(
            service_count=Count("services", filter=Q(services__is_active=True), distinct=True)
        ).order_by("name")


class ServiceViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ServiceSerializer
    permission_classes = [permissions.AllowAny]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_class = ServiceFilter
    ordering_fields = ["name", "price", "created_at", "avg_rating"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return _annotated_services_qs().filter(is_active=True)


class ProviderServiceViewSet(viewsets.ModelViewSet):
    serializer_class = ServiceSerializer
    permission_classes = [IsProviderOrAdmin]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_class = ServiceFilter
    ordering_fields = ["name", "price", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Service.objects.none()
        return _annotated_services_qs().filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
