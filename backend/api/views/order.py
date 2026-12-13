from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from homeser.emails import send_templated_email
from orders.models import Order
from payments.gateway import SSLCommerzGateway
from payments.models import Payment, PaymentLog, SiteSettings

from ..filters import OrderFilter
from ..serializers import CheckoutSerializer, OrderSerializer, PaymentActionSerializer


def _mark_payment_completed(payment: Payment, validation_data: dict) -> Order:
    payment.status = Payment.Status.COMPLETED
    payment.val_id = validation_data.get("val_id", payment.val_id or "MOCK_VAL")
    payment.bank_tran_id = validation_data.get("bank_tran_id", payment.bank_tran_id or "MOCK_BANK")
    payment.card_type = validation_data.get("card_type", payment.card_type or "TEST")
    payment.validation_response = validation_data
    payment.save()

    PaymentLog.objects.create(payment=payment, action="payment_completed", data=validation_data)

    order = payment.order
    order.payment_status = Order.PaymentStatus.PAID
    if order.status == Order.Status.PENDING:
        order.status = Order.Status.CONFIRMED
    order.save(update_fields=["payment_status", "status", "updated_at"])

    send_templated_email(
        subject=f"Payment Confirmed - {order.order_id}",
        template_name="emails/payment_confirmation.html",
        context={
            "user": order.user,
            "order": order,
            "order_url": f"{settings.FRONTEND_URL}/dashboard/orders/{order.id}",
        },
        recipient_list=[order.user.email],
    )
    return order


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CheckoutSerializer

    @extend_schema(request=CheckoutSerializer, responses={201: OpenApiTypes.OBJECT})
    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = (
            Order.objects.select_for_update()
            .prefetch_related("items__service")
            .filter(user=request.user, status=Order.Status.DRAFT)
            .first()
        )
        if not cart or not cart.items.exists():
            return Response({"detail": "Your cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

        cart.customer_name = serializer.validated_data["customer_name"]
        cart.customer_address = serializer.validated_data["customer_address"]
        cart.customer_phone = serializer.validated_data["customer_phone"]
        cart.recalculate_totals(SiteSettings.load().tax_multiplier)
        cart.status = Order.Status.PENDING
        cart.payment_status = Order.PaymentStatus.PENDING
        cart.save(
            update_fields=[
                "customer_name",
                "customer_address",
                "customer_phone",
                "status",
                "payment_status",
                "updated_at",
            ]
        )

        try:
            session = SSLCommerzGateway().create_session(cart)
        except Exception as exc:
            raise ValueError(str(exc)) from exc

        send_templated_email(
            subject=f"Order Placed - {cart.order_id}",
            template_name="emails/order_confirmation.html",
            context={
                "user": request.user,
                "order": cart,
                "order_url": f"{settings.FRONTEND_URL}/dashboard/orders/{cart.id}",
            },
            recipient_list=[request.user.email],
        )

        return Response(
            {
                "order_id": cart.id,
                "order_number": cart.order_id,
                "payment_url": session["payment_url"],
                "total": str(cart.total),
                "mock_mode": session["mock_mode"],
            },
            status=status.HTTP_201_CREATED,
        )


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_class = OrderFilter

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()
        return (
            Order.objects.filter(user=self.request.user)
            .exclude(status=Order.Status.DRAFT)
            .select_related("user", "payment")
            .prefetch_related("items__service__category")
            .order_by("-created_at")
        )

    @extend_schema(request=None, responses={200: OrderSerializer})
    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.status not in {Order.Status.PENDING, Order.Status.CONFIRMED}:
            return Response(
                {"detail": f"Cannot cancel order in '{order.status}' status."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        order.transition_to(Order.Status.CANCELLED)
        return Response(OrderSerializer(order).data)


class PaymentMockCompleteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=None, responses={200: OrderSerializer})
    @transaction.atomic
    def post(self, request, order_id: int):
        if not settings.SSLCOMMERZ_MOCK:
            return Response(
                {"detail": "Mock payment completion is disabled."},
                status=status.HTTP_403_FORBIDDEN,
            )

        order = get_object_or_404(
            Order.objects.select_related("payment", "user").prefetch_related("items__service"),
            pk=order_id,
        )
        if order.user_id != request.user.id and request.user.role != User.Role.ADMIN:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)

        payment = getattr(order, "payment", None)
        if not payment:
            return Response({"detail": "Payment record not found."}, status=status.HTTP_404_NOT_FOUND)

        if payment.status == Payment.Status.COMPLETED:
            return Response(OrderSerializer(order).data)

        updated_order = _mark_payment_completed(
            payment,
            {"mode": "mock", "status": "VALID", "tran_id": payment.transaction_id},
        )
        return Response(OrderSerializer(updated_order).data)


@extend_schema(exclude=True)
class PaymentCallbackView(APIView):
    permission_classes = [permissions.AllowAny]

    def _handle(self, request, outcome: str):
        tran_id = request.data.get("tran_id") or request.query_params.get("tran_id", "")
        val_id = request.data.get("val_id") or request.query_params.get("val_id", "")
        payment = Payment.objects.select_related("order").filter(transaction_id=tran_id).first()
        order_id = payment.order_id if payment else 0

        if outcome == "success" and payment and val_id:
            try:
                validation = SSLCommerzGateway().validate_transaction(val_id, tran_id)
                _mark_payment_completed(payment, validation)
                return redirect(f"{settings.FRONTEND_URL}/payment-success/{order_id}")
            except Exception:
                return redirect(f"{settings.FRONTEND_URL}/payment-fail/{order_id}")

        if payment and outcome in {"fail", "cancel"}:
            new_status = Payment.Status.FAILED if outcome == "fail" else Payment.Status.CANCELLED
            payment.status = new_status
            payment.save(update_fields=["status", "updated_at"])
            payment.order.payment_status = (
                Order.PaymentStatus.FAILED if outcome == "fail" else Order.PaymentStatus.UNPAID
            )
            payment.order.save(update_fields=["payment_status", "updated_at"])

        route = "payment-fail" if outcome == "fail" else "payment-cancel"
        return redirect(f"{settings.FRONTEND_URL}/{route}/{order_id}")

    def post(self, request, outcome: str):
        return self._handle(request, outcome)

    def get(self, request, outcome: str):
        return self._handle(request, outcome)


class PaymentIPNView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(request=OpenApiTypes.OBJECT, responses={200: OpenApiTypes.OBJECT})
    @transaction.atomic
    def post(self, request):
        val_id = request.data.get("val_id", "")
        tran_id = request.data.get("tran_id", "")
        if not val_id or not tran_id:
            return Response({"detail": "val_id and tran_id are required."}, status=status.HTTP_400_BAD_REQUEST)

        payment = get_object_or_404(Payment.objects.select_related("order__user"), transaction_id=tran_id)
        try:
            validation = SSLCommerzGateway().validate_transaction(val_id, tran_id)
        except Exception as exc:
            payment.status = Payment.Status.FAILED
            payment.save(update_fields=["status", "updated_at"])
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        _mark_payment_completed(payment, validation)
        return Response({"detail": "IPN processed."})


class PaymentDisputeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = PaymentActionSerializer

    @extend_schema(request=PaymentActionSerializer, responses={200: OpenApiTypes.OBJECT})
    @transaction.atomic
    def post(self, request, payment_id: int):
        serializer = PaymentActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payment = get_object_or_404(Payment.objects.select_related("order"), pk=payment_id)
        if payment.order.user_id != request.user.id and request.user.role != User.Role.ADMIN:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)

        if payment.status != Payment.Status.COMPLETED:
            return Response(
                {"detail": "Only completed payments can be disputed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.status = Payment.Status.DISPUTED
        payment.save(update_fields=["status", "updated_at"])
        payment.order.payment_status = Order.PaymentStatus.DISPUTED
        if payment.order.status in {Order.Status.COMPLETED, Order.Status.REFUNDED}:
            payment.order.status = Order.Status.DISPUTED
        payment.order.save(update_fields=["payment_status", "status", "updated_at"])
        PaymentLog.objects.create(
            payment=payment,
            action="dispute_initiated",
            data={"reason": serializer.validated_data["reason"], "user_id": request.user.id},
        )
        return Response({"detail": "Dispute initiated.", "payment_id": payment.id})
