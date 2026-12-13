from django.contrib import admin

from .models import Review, Service, ServiceCategory


@admin.register(ServiceCategory)
class ServiceCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Service)
class ServiceAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "owner", "price", "is_active", "created_at")
    list_filter = ("is_active", "category")
    search_fields = ("name", "short_desc", "owner__email")
    raw_id_fields = ("owner",)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("service", "user", "rating", "created_at")
    list_filter = ("rating",)
    search_fields = ("service__name", "user__email", "text")
