from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from orders.models import Order
from services.models import Review, Service

from ..filters import ReviewFilter
from ..permissions import IsOwnerOrAdmin
from ..serializers import ReviewSerializer


class ServiceReviewListCreateView(generics.ListCreateAPIView):
    serializer_class = ReviewSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = ReviewFilter

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Review.objects.none()
        return (
            Review.objects.filter(service_id=self.kwargs["service_id"])
            .select_related("user", "service")
            .order_by("-created_at")
        )

    def perform_create(self, serializer):
        service = get_object_or_404(Service, pk=self.kwargs["service_id"], is_active=True)
        has_ordered = Order.objects.filter(
            user=self.request.user,
            items__service=service,
        ).exclude(status__in=[Order.Status.DRAFT, Order.Status.CANCELLED]).exists()

        if not has_ordered:
            raise ValidationError("You can only review services you have ordered.")

        if Review.objects.filter(service=service, user=self.request.user).exists():
            raise ValidationError("You have already reviewed this service.")

        try:
            with transaction.atomic():
                serializer.save(user=self.request.user, service=service)
        except IntegrityError as exc:
            raise ValidationError("You have already reviewed this service.") from exc


class MyReviewsListView(generics.ListAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Review.objects.none()
        return (
            Review.objects.filter(user=self.request.user)
            .select_related("user", "service")
            .order_by("-created_at")
        )


class ReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]

    def get_queryset(self):
        return Review.objects.select_related("user", "service")
