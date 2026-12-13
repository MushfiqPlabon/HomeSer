from django.contrib import admin

from .models import Payment, PaymentLog, SiteSettings


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("transaction_id", "order", "amount", "currency", "status", "created_at")
    list_filter = ("status", "currency")
    search_fields = ("transaction_id", "order__order_id")


@admin.register(PaymentLog)
class PaymentLogAdmin(admin.ModelAdmin):
    list_display = ("payment", "action", "created_at")
    list_filter = ("action",)


@admin.register(SiteSettings)
class SiteSettingsAdmin(admin.ModelAdmin):
    list_display = ("site_name", "currency", "tax_rate", "maintenance_mode", "updated_at")
