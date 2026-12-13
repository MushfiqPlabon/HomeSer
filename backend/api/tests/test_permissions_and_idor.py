from payments.models import Payment
from services.models import Review


def test_role_based_access_control(auth_client, customer, provider, admin_user):
    cust_client = auth_client(customer)
    prov_client = auth_client(provider)
    adm_client = auth_client(admin_user)

    assert cust_client.get("/api/admin/users/").status_code == 403
    assert cust_client.get("/api/admin/analytics/").status_code == 403
    assert cust_client.get("/api/provider/services/").status_code == 403

    assert prov_client.get("/api/admin/orders/").status_code == 403
    assert prov_client.get("/api/provider/services/").status_code == 200

    assert adm_client.get("/api/admin/users/").status_code == 200
    assert adm_client.get("/api/admin/analytics/").status_code == 200


def test_idor_protections_across_resources(
    auth_client,
    customer,
    other_customer,
    provider,
    other_provider,
    service,
    purchased_order,
):
    other_prov_client = auth_client(other_provider)
    assert other_prov_client.get(f"/api/provider/services/{service.id}/").status_code == 404
    assert (
        other_prov_client.patch(
            f"/api/provider/services/{service.id}/",
            {"price": "9999.00"},
            format="json",
        ).status_code
        == 404
    )
    assert other_prov_client.delete(f"/api/provider/services/{service.id}/").status_code == 404

    other_cust_client = auth_client(other_customer)
    assert other_cust_client.get(f"/api/orders/{purchased_order.id}/").status_code == 404
    assert other_cust_client.post(f"/api/orders/{purchased_order.id}/cancel/").status_code == 404

    payment = Payment.objects.create(
        order=purchased_order,
        transaction_id="TX-IDOR-1",
        amount=purchased_order.total,
        status=Payment.Status.COMPLETED,
    )
    assert (
        other_cust_client.post(
            f"/api/payments/{payment.id}/dispute/",
            {"reason": "Not mine"},
            format="json",
        ).status_code
        == 403
    )

    review = Review.objects.create(service=service, user=customer, rating=5, text="Great service!")
    assert (
        other_cust_client.patch(
            f"/api/reviews/{review.id}/",
            {"rating": 1},
            format="json",
        ).status_code
        == 403
    )
    assert other_cust_client.delete(f"/api/reviews/{review.id}/").status_code == 403
