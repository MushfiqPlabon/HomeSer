from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order, OrderItem
from payments.models import SiteSettings
from services.models import Service

from ..serializers import (
    CartItemCreateSerializer,
    CartItemUpdateSerializer,
    OrderSerializer,
)


def _draft_cart_queryset():
    return Order.objects.select_related("user", "payment").prefetch_related(
        "items__service__category"
    )


def _empty_cart_payload(user) -> dict:
    return {
        "id": None,
        "order_id": None,
        "user_id": user.id,
        "user_email": user.email,
        "status": Order.Status.DRAFT,
        "payment_status": Order.PaymentStatus.UNPAID,
        "customer_name": "",
        "customer_address": "",
        "customer_phone": "",
        "subtotal": "0.00",
        "tax": "0.00",
        "total": "0.00",
        "total_items": 0,
        "items": [],
        "payment": None,
        "created_at": None,
        "updated_at": None,
    }


def _serialize_cart(order: Order) -> dict:
    fresh = _draft_cart_queryset().get(pk=order.pk)
    return OrderSerializer(fresh).data


class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: OrderSerializer})
    def get(self, request):
        cart = _draft_cart_queryset().filter(user=request.user, status=Order.Status.DRAFT).first()
        if not cart:
            return Response(_empty_cart_payload(request.user))
        return Response(OrderSerializer(cart).data)


class CartItemsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=CartItemCreateSerializer, responses={200: OrderSerializer})
    @transaction.atomic
    def post(self, request):
        serializer = CartItemCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        service = get_object_or_404(
            Service,
            pk=serializer.validated_data["service_id"],
            is_active=True,
        )
        quantity = serializer.validated_data["quantity"]

        cart, _ = Order.objects.select_for_update().get_or_create(
            user=request.user,
            status=Order.Status.DRAFT,
            defaults={"payment_status": Order.PaymentStatus.UNPAID},
        )

        item, created = OrderItem.objects.get_or_create(
            order=cart,
            service=service,
            defaults={"quantity": quantity, "unit_price": service.price},
        )
        if not created:
            OrderItem.objects.filter(pk=item.pk).update(
                quantity=F("quantity") + quantity,
                unit_price=service.price,
            )

        cart.recalculate_totals(SiteSettings.load().tax_multiplier)
        return Response(_serialize_cart(cart))


class CartItemDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=CartItemUpdateSerializer, responses={200: OrderSerializer})
    @transaction.atomic
    def patch(self, request, service_id: int):
        serializer = CartItemUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        quantity = serializer.validated_data["quantity"]

        cart = get_object_or_404(Order, user=request.user, status=Order.Status.DRAFT)
        item = get_object_or_404(OrderItem, order=cart, service_id=service_id)

        if quantity == 0:
            item.delete()
        else:
            item.quantity = quantity
            item.save(update_fields=["quantity", "updated_at"])

        cart.recalculate_totals(SiteSettings.load().tax_multiplier)
        return Response(_serialize_cart(cart))

    @extend_schema(responses={200: OrderSerializer})
    @transaction.atomic
    def delete(self, request, service_id: int):
        cart = get_object_or_404(Order, user=request.user, status=Order.Status.DRAFT)
        deleted_count, _ = OrderItem.objects.filter(order=cart, service_id=service_id).delete()
        if deleted_count == 0:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)

        cart.recalculate_totals(SiteSettings.load().tax_multiplier)
        return Response(_serialize_cart(cart))
