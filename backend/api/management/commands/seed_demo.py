from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import UserProfile
from orders.models import Order, OrderItem
from payments.models import Payment, SiteSettings
from services.models import Review, Service, ServiceCategory

User = get_user_model()


class Command(BaseCommand):
    help = "Idempotently seed demo users, categories, services, orders, and reviews."

    @transaction.atomic
    def handle(self, *args, **options):
        SiteSettings.load()

        demo_users = [
            ("admin@example.com", "admin", "Admin", "User", "AdminPass123!", User.Role.ADMIN),
            ("rahman@example.com", "rahman_khan", "Rahman", "Khan", "Rahman123!", User.Role.PROVIDER),
            ("ahmed@example.com", "ahmed_hossain", "Ahmed", "Hossain", "Ahmed123!", User.Role.PROVIDER),
            ("aktera@example.com", "aktera_begum", "Aktera", "Begum", "Aktera123!", User.Role.CUSTOMER),
            ("mahmud@example.com", "mahmud_hasan", "Mahmud", "Hasan", "Mahmud123!", User.Role.CUSTOMER),
        ]

        users_by_email: dict[str, User] = {}
        for email, username, first, last, password, role in demo_users:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "username": username,
                    "first_name": first,
                    "last_name": last,
                    "role": role,
                    "is_superuser": role == User.Role.ADMIN,
                },
            )
            if created:
                user.set_password(password)
                user.save()
            UserProfile.objects.get_or_create(
                user=user,
                defaults={"bio": f"{first} {last} ({role})", "phone": "01711000000", "address": "Dhaka"},
            )
            users_by_email[email] = user

        categories_data = [
            ("Cleaning", "Deep home and office cleaning services."),
            ("Plumbing", "Pipe repairs, leak fixes, and fixture installations."),
            ("Electrical", "Wiring, breaker maintenance, and lighting setup."),
            ("AC Repair", "Air conditioner servicing, gas refill, and diagnostics."),
            ("Furniture Assembly", "Flat-pack and custom furniture assembly."),
            ("Painting", "Interior and exterior wall painting."),
        ]
        categories: dict[str, ServiceCategory] = {}
        for name, desc in categories_data:
            cat, _ = ServiceCategory.objects.get_or_create(name=name, defaults={"description": desc})
            categories[name] = cat

        provider_1 = users_by_email["rahman@example.com"]
        provider_2 = users_by_email["ahmed@example.com"]
        services_data = [
            ("Home Deep Cleaning", "Cleaning", provider_1, "Full home deep clean", "Complete room-by-room sanitization, mopping, and kitchen degreasing.", Decimal("2500.00")),
            ("Office Cleaning", "Cleaning", provider_1, "Commercial workspace clean", "Desk, meeting room, and restroom sanitization for offices.", Decimal("2000.00")),
            ("Leak Repair", "Plumbing", provider_1, "Fast pipe and faucet repair", "Inspection and sealing of leaking kitchen or bathroom pipes.", Decimal("800.00")),
            ("Drain Unblocking", "Plumbing", provider_2, "High-pressure drain clearing", "Clog removal for sinks, floor drains, and bathroom lines.", Decimal("650.00")),
            ("Electrical Wiring", "Electrical", provider_2, "Safe residential rewiring", "Outlet, switchboard, and circuit breaker diagnostics and wiring.", Decimal("1500.00")),
            ("AC Servicing", "AC Repair", provider_2, "Split & window AC tune-up", "Coil wash, filter cleaning, and cooling efficiency check.", Decimal("1800.00")),
            ("Furniture Assembly", "Furniture Assembly", provider_1, "Bed, wardrobe & desk setup", "Precision assembly with level checks and wall anchoring.", Decimal("1200.00")),
            ("Room Repainting", "Painting", provider_2, "Smooth interior wall finish", "Two-coat low-VOC interior wall painting per room.", Decimal("3500.00")),
        ]

        services: list[Service] = []
        for name, cat_name, owner, short_desc, desc, price in services_data:
            svc, _ = Service.objects.get_or_create(
                name=name,
                defaults={
                    "category": categories[cat_name],
                    "owner": owner,
                    "short_desc": short_desc,
                    "description": desc,
                    "price": price,
                    "is_active": True,
                },
            )
            services.append(svc)

        customer = users_by_email["aktera@example.com"]
        if not Order.objects.filter(user=customer).exclude(status=Order.Status.DRAFT).exists():
            order = Order.objects.create(
                user=customer,
                status=Order.Status.COMPLETED,
                payment_status=Order.PaymentStatus.PAID,
                customer_name="Aktera Begum",
                customer_address="Banani, Dhaka",
                customer_phone="01711000001",
            )
            OrderItem.objects.create(order=order, service=services[0], quantity=1, unit_price=services[0].price)
            OrderItem.objects.create(order=order, service=services[2], quantity=1, unit_price=services[2].price)
            order.recalculate_totals(SiteSettings.load().tax_multiplier)
            Payment.objects.create(
                order=order,
                transaction_id=f"SEED-{order.order_id}",
                amount=order.total,
                status=Payment.Status.COMPLETED,
                card_type="VISA",
            )
            Review.objects.get_or_create(
                service=services[0],
                user=customer,
                defaults={"rating": 5, "text": "Spotless deep clean and punctual technician!"},
            )
            Review.objects.get_or_create(
                service=services[2],
                user=customer,
                defaults={"rating": 4, "text": "Fixed the kitchen sink leak in under 30 minutes."},
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
