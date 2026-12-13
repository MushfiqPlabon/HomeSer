import uuid
from decimal import Decimal

import httpx
from django.conf import settings

from orders.models import Order
from payments.models import Payment, PaymentLog


class SSLCommerzGateway:
    """Thin SSLCommerz HTTP client with deterministic local mock mode for dev/testing."""

    def __init__(self) -> None:
        base = (
            "https://sandbox.sslcommerz.com"
            if settings.SSLCOMMERZ_IS_SANDBOX
            else "https://securepay.sslcommerz.com"
        )
        self.init_url = f"{base}/gwprocess/v4/api.php"
        self.validate_url = f"{base}/validator/api/validationserverAPI.php"

    def create_session(self, order: Order) -> dict:
        tran_id = f"HS-{order.order_id}-{uuid.uuid4().hex[:8].upper()}"

        if settings.SSLCOMMERZ_MOCK:
            payment, _ = Payment.objects.update_or_create(
                order=order,
                defaults={
                    "transaction_id": tran_id,
                    "session_key": f"mock_{tran_id}",
                    "amount": order.total,
                    "status": Payment.Status.PENDING,
                    "gateway_response": {"mode": "mock", "status": "SUCCESS"},
                },
            )
            PaymentLog.objects.create(
                payment=payment,
                action="mock_session_created",
                data={"tran_id": tran_id},
            )
            return {
                "payment": payment,
                "payment_url": f"{settings.FRONTEND_URL}/payment-success/{order.id}?mock=1&tran_id={tran_id}",
                "mock_mode": True,
            }

        payload = {
            "store_id": settings.SSLCOMMERZ_STORE_ID,
            "store_passwd": settings.SSLCOMMERZ_STORE_PASS,
            "total_amount": str(order.total),
            "currency": "BDT",
            "tran_id": tran_id,
            "success_url": f"{settings.BACKEND_URL}/api/payments/callback/success/",
            "fail_url": f"{settings.BACKEND_URL}/api/payments/callback/fail/",
            "cancel_url": f"{settings.BACKEND_URL}/api/payments/callback/cancel/",
            "ipn_url": f"{settings.BACKEND_URL}/api/payments/ipn/",
            "cus_name": order.customer_name or order.user.get_full_name() or order.user.username,
            "cus_email": order.user.email,
            "cus_add1": order.customer_address or "Dhaka",
            "cus_city": "Dhaka",
            "cus_postcode": "1000",
            "cus_country": "Bangladesh",
            "cus_phone": order.customer_phone or "01700000000",
            "shipping_method": "NO",
            "product_name": "HomeSer Services",
            "product_category": "service",
            "product_profile": "general",
        }

        with httpx.Client(timeout=15.0) as client:
            resp = client.post(self.init_url, data=payload)
            resp.raise_for_status()
            data = resp.json()

        payment, _ = Payment.objects.update_or_create(
            order=order,
            defaults={
                "transaction_id": tran_id,
                "session_key": data.get("sessionkey", ""),
                "amount": order.total,
                "status": Payment.Status.PENDING,
                "gateway_response": data,
            },
        )
        PaymentLog.objects.create(payment=payment, action="session_created", data=data)

        if data.get("status") != "SUCCESS" or not data.get("GatewayPageURL"):
            raise ValueError(data.get("failedreason") or "Failed to initialize payment session.")

        return {
            "payment": payment,
            "payment_url": data["GatewayPageURL"],
            "mock_mode": False,
        }

    def validate_transaction(self, val_id: str, tran_id: str) -> dict:
        if settings.SSLCOMMERZ_MOCK:
            payment = Payment.objects.select_related("order").get(transaction_id=tran_id)
            return {"status": "VALID", "tran_id": tran_id, "amount": str(payment.amount), "currency": payment.currency}

        with httpx.Client(timeout=15.0) as client:
            resp = client.get(
                self.validate_url,
                params={
                    "val_id": val_id,
                    "store_id": settings.SSLCOMMERZ_STORE_ID,
                    "store_passwd": settings.SSLCOMMERZ_STORE_PASS,
                    "format": "json",
                },
            )
            resp.raise_for_status()
            data = resp.json()

        payment = Payment.objects.select_related("order").get(transaction_id=tran_id)
        if (
            data.get("status") not in {"VALID", "VALIDATED"}
            or data.get("tran_id") != tran_id
            or Decimal(str(data.get("amount", "0"))) != payment.amount
            or data.get("currency") != payment.currency
        ):
            raise ValueError("Payment gateway validation failed.")
        return data
