from decimal import Decimal

import pytest
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User, UserProfile
from orders.models import Order, OrderItem
from payments.models import SiteSettings
from services.models import Service, ServiceCategory


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def make_user(db):
    def _create(
        email: str,
        username: str,
        role: str = User.Role.CUSTOMER,
        password: str = "StrongPass123!",
    ) -> User:
        user = User.objects.create_user(
            email=email,
            username=username,
            password=password,
            first_name=username.title(),
            last_name="Tester",
            role=role,
        )
        UserProfile.objects.create(user=user, phone="01711000000", address="Dhaka")
        return user

    return _create


@pytest.fixture
def customer(make_user) -> User:
    return make_user("customer@example.com", "customer1", User.Role.CUSTOMER)


@pytest.fixture
def other_customer(make_user) -> User:
    return make_user("other@example.com", "customer2", User.Role.CUSTOMER)


@pytest.fixture
def provider(make_user) -> User:
    return make_user("provider@example.com", "provider1", User.Role.PROVIDER)


@pytest.fixture
def other_provider(make_user) -> User:
    return make_user("provider2@example.com", "provider2", User.Role.PROVIDER)


@pytest.fixture
def admin_user(make_user) -> User:
    return make_user("admin@example.com", "admin1", User.Role.ADMIN)


@pytest.fixture
def auth_client():
    def _client(user: User) -> APIClient:
        client = APIClient()
        token = str(RefreshToken.for_user(user).access_token)
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        return client

    return _client


@pytest.fixture
def category(db) -> ServiceCategory:
    return ServiceCategory.objects.create(name="Cleaning", description="Cleaning services")


@pytest.fixture
def service(db, provider, category) -> Service:
    return Service.objects.create(
        owner=provider,
        category=category,
        name="Deep Home Cleaning",
        short_desc="Full home deep cleaning service",
        description="Thorough sanitization of bedrooms, kitchen, and bathrooms.",
        price=Decimal("1000.00"),
        is_active=True,
    )


@pytest.fixture
def purchased_order(db, customer, service) -> Order:
    SiteSettings.load()
    order = Order.objects.create(
        user=customer,
        status=Order.Status.CONFIRMED,
        payment_status=Order.PaymentStatus.PAID,
        customer_name="Customer One",
        customer_address="Dhaka",
        customer_phone="01711000000",
    )
    OrderItem.objects.create(order=order, service=service, quantity=1, unit_price=service.price)
    order.recalculate_totals(Decimal("0.05"))
    return order
