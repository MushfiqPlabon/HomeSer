from django.db.models import Q
from django_filters import rest_framework as filters

from orders.models import Order
from services.models import Review, Service


class ServiceFilter(filters.FilterSet):
    category = filters.NumberFilter(field_name="category_id")
    min_price = filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="price", lookup_expr="lte")
    is_active = filters.BooleanFilter(field_name="is_active")
    search = filters.CharFilter(method="filter_search")

    class Meta:
        model = Service
        fields = ["category", "min_price", "max_price", "is_active"]

    def filter_search(self, queryset, name, value):
        term = value.strip()
        if not term:
            return queryset
        return queryset.filter(
            Q(name__icontains=term)
            | Q(short_desc__icontains=term)
            | Q(description__icontains=term)
            | Q(category__name__icontains=term)
        )


class OrderFilter(filters.FilterSet):
    status = filters.CharFilter(field_name="status")
    payment_status = filters.CharFilter(field_name="payment_status")
    order_id = filters.CharFilter(field_name="order_id", lookup_expr="icontains")

    class Meta:
        model = Order
        fields = ["status", "payment_status", "order_id"]


class ReviewFilter(filters.FilterSet):
    service = filters.NumberFilter(field_name="service_id")
    user = filters.NumberFilter(field_name="user_id")
    min_rating = filters.NumberFilter(field_name="rating", lookup_expr="gte")
    max_rating = filters.NumberFilter(field_name="rating", lookup_expr="lte")

    class Meta:
        model = Review
        fields = ["service", "user", "min_rating", "max_rating"]
