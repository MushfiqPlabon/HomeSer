import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import DecimalField, F, Q, Sum
from django.db.models.functions import Coalesce

from homeser.models import TimeStampedModel
from services.models import Service


class Order(TimeStampedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        PROCESSING = "processing", "Processing"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        REFUNDED = "refunded", "Refunded"
        DISPUTED = "disputed", "Disputed"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid", "Unpaid"
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"
        DISPUTED = "disputed", "Disputed"

    VALID_TRANSITIONS: dict[str, frozenset[str]] = {
        Status.DRAFT: frozenset({Status.PENDING, Status.CANCELLED}),
        Status.PENDING: frozenset({Status.CONFIRMED, Status.PROCESSING, Status.CANCELLED}),
        Status.CONFIRMED: frozenset({Status.PROCESSING, Status.CANCELLED}),
        Status.PROCESSING: frozenset({Status.COMPLETED, Status.CANCELLED}),
        Status.COMPLETED: frozenset({Status.REFUNDED, Status.DISPUTED}),
        Status.CANCELLED: frozenset(),
        Status.REFUNDED: frozenset({Status.DISPUTED}),
        Status.DISPUTED: frozenset({Status.REFUNDED, Status.COMPLETED}),
    }

    order_id = models.CharField(max_length=32, unique=True, db_index=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="orders",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
        db_index=True,
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.UNPAID,
        db_index=True,
    )
    customer_name = models.CharField(max_length=120, blank=True)
    customer_address = models.TextField(blank=True)
    customer_phone = models.CharField(max_length=20, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    tax = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    total = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(status="draft"),
                name="unique_user_draft_order",
            )
        ]
        indexes = [
            models.Index(fields=["user", "status", "-created_at"]),
            models.Index(fields=["status", "-created_at"]),
            models.Index(fields=["payment_status", "status"]),
        ]

    def save(self, *args, **kwargs):
        if not self.order_id:
            self.order_id = f"ORD-{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)

    def recalculate_totals(self, tax_rate: Decimal) -> "Order":
        agg = self.items.aggregate(
            subtotal=Coalesce(
                Sum(F("quantity") * F("unit_price"), output_field=DecimalField(max_digits=10, decimal_places=2)),
                Decimal("0.00"),
            )
        )
        subtotal = Decimal(agg["subtotal"]).quantize(Decimal("0.01"))
        tax = (subtotal * tax_rate).quantize(Decimal("0.01"))
        total = (subtotal + tax).quantize(Decimal("0.01"))
        Order.objects.filter(pk=self.pk).update(subtotal=subtotal, tax=tax, total=total)
        self.subtotal = subtotal
        self.tax = tax
        self.total = total
        return self

    def transition_to(self, new_status: str) -> None:
        if new_status not in self.VALID_TRANSITIONS.get(self.status, frozenset()):
            raise ValueError(f"Cannot transition order from '{self.status}' to '{new_status}'.")
        self.status = new_status
        self.save(update_fields=["status", "updated_at"])

    def __str__(self) -> str:
        return f"{self.order_id} ({self.status})"


class OrderItem(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    service = models.ForeignKey(Service, on_delete=models.PROTECT, related_name="order_items")
    quantity = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    unit_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["order", "service"], name="unique_order_service")
        ]

    @property
    def total_price(self) -> Decimal:
        return (self.unit_price * self.quantity).quantize(Decimal("0.01"))

    def __str__(self) -> str:
        return f"{self.service.name} x{self.quantity}"
