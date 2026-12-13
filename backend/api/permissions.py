from rest_framework.permissions import BasePermission

from accounts.models import User


class IsAdmin(BasePermission):
    """O(1) admin role check."""

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role == User.Role.ADMIN or user.is_staff or user.is_superuser)
        )


class IsProviderOrAdmin(BasePermission):
    """O(1) service provider or admin check."""

    ALLOWED_ROLES = frozenset({User.Role.PROVIDER, User.Role.ADMIN})

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role in self.ALLOWED_ROLES or user.is_staff or user.is_superuser)
        )


class IsOwnerOrAdmin(BasePermission):
    """O(1) object ownership check supporting `owner` or `user` foreign keys."""

    def has_object_permission(self, request, view, obj) -> bool:
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.role == User.Role.ADMIN or user.is_staff or user.is_superuser:
            return True
        owner_id = getattr(obj, "owner_id", None) or getattr(obj, "user_id", None)
        return owner_id == user.id
