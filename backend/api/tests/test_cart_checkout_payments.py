from orders.models import Order


def test_cart_checkout_mock_payment_and_admin_lifecycle(auth_client, customer, admin_user, service):
    cust_client = auth_client(customer)
    adm_client = auth_client(admin_user)

    # Empty cart does not create DB draft row
    empty = cust_client.get("/api/cart/")
    assert empty.status_code == 200
    assert empty.data["items"] == []
    assert Order.objects.filter(user=customer).count() == 0

    # Add item twice increments atomically + calculates 5% tax
    add1 = cust_client.post("/api/cart/items/", {"service_id": service.id, "quantity": 1}, format="json")
    assert add1.status_code == 200
    assert add1.data["subtotal"] == "1000.00"
    assert add1.data["tax"] == "50.00"
    assert add1.data["total"] == "1050.00"

    add2 = cust_client.post("/api/cart/items/", {"service_id": service.id, "quantity": 1}, format="json")
    assert add2.status_code == 200
    assert add2.data["total_items"] == 2
    assert add2.data["total"] == "2100.00"

    # Update quantity
    patch = cust_client.patch(f"/api/cart/items/{service.id}/", {"quantity": 3}, format="json")
    assert patch.status_code == 200
    assert patch.data["subtotal"] == "3000.00"
    assert patch.data["total"] == "3150.00"

    # Checkout
    checkout = cust_client.post(
        "/api/checkout/",
        {
            "customer_name": "Aktera Begum",
            "customer_address": "Gulshan, Dhaka",
            "customer_phone": "01711223344",
        },
        format="json",
    )
    assert checkout.status_code == 201
    order_id = checkout.data["order_id"]
    assert checkout.data["mock_mode"] is True

    # Cart is now empty again
    assert cust_client.get("/api/cart/").data["items"] == []

    # Complete mock payment
    paid = cust_client.post(f"/api/payments/mock-complete/{order_id}/")
    assert paid.status_code == 200
    assert paid.data["payment_status"] == "paid"
    assert paid.data["status"] == "confirmed"
    payment_id = paid.data["payment"]["id"]

    # Invalid transition rejected (confirmed -> completed directly is invalid)
    bad_transition = adm_client.patch(
        f"/api/admin/orders/{order_id}/status/",
        {"status": "completed"},
        format="json",
    )
    assert bad_transition.status_code == 400

    # Valid transitions: confirmed -> processing -> completed
    assert (
        adm_client.patch(
            f"/api/admin/orders/{order_id}/status/",
            {"status": "processing"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        adm_client.patch(
            f"/api/admin/orders/{order_id}/status/",
            {"status": "completed"},
            format="json",
        ).status_code
        == 200
    )

    # Admin refund
    refund = adm_client.post(
        f"/api/admin/payments/{payment_id}/refund/",
        {"reason": "Customer requested refund"},
        format="json",
    )
    assert refund.status_code == 200
    assert refund.data["status"] == "refunded"
