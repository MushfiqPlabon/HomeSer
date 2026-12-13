def test_public_catalog_filter_and_provider_crud(api_client, auth_client, provider, category, service):
    list_res = api_client.get("/api/services/?search=Deep&ordering=price")
    assert list_res.status_code == 200
    assert list_res.data["count"] == 1
    assert list_res.data["results"][0]["name"] == "Deep Home Cleaning"

    cat_res = api_client.get("/api/categories/")
    assert cat_res.status_code == 200
    assert cat_res.data[0]["service_count"] == 1

    prov_client = auth_client(provider)
    create_res = prov_client.post(
        "/api/provider/services/",
        {
            "name": "Sofa Steam Cleaning",
            "category_id": category.id,
            "short_desc": "Steam clean any sofa set",
            "description": "Deep steam extraction for fabric and microfiber sofas.",
            "price": "1500.00",
            "is_active": True,
        },
        format="json",
    )
    assert create_res.status_code == 201
    assert create_res.data["category"]["id"] == category.id
    assert create_res.data["owner_id"] == provider.id


def test_review_lifecycle_and_rating_annotations(
    api_client, auth_client, customer, other_customer, service, purchased_order
):
    # Cannot review without ordering
    unpurchased_client = auth_client(other_customer)
    blocked = unpurchased_client.post(
        f"/api/services/{service.id}/reviews/",
        {"rating": 5, "text": "Never ordered"},
        format="json",
    )
    assert blocked.status_code == 400

    cust_client = auth_client(customer)
    created = cust_client.post(
        f"/api/services/{service.id}/reviews/",
        {"rating": 4, "text": "Very clean and punctual."},
        format="json",
    )
    assert created.status_code == 201
    review_id = created.data["id"]

    # Duplicate review rejected
    dup = cust_client.post(
        f"/api/services/{service.id}/reviews/",
        {"rating": 5, "text": "Duplicate"},
        format="json",
    )
    assert dup.status_code == 400

    svc_res = api_client.get(f"/api/services/{service.id}/")
    assert svc_res.status_code == 200
    assert svc_res.data["avg_rating"] == 4.0
    assert svc_res.data["review_count"] == 1

    # Update updates live SQL annotation
    upd = cust_client.patch(f"/api/reviews/{review_id}/", {"rating": 5}, format="json")
    assert upd.status_code == 200
    assert api_client.get(f"/api/services/{service.id}/").data["avg_rating"] == 5.0

    # My reviews list
    mine = cust_client.get("/api/reviews/mine/")
    assert mine.status_code == 200
    assert mine.data["count"] == 1

    # Delete resets rating
    assert cust_client.delete(f"/api/reviews/{review_id}/").status_code == 204
    svc_after = api_client.get(f"/api/services/{service.id}/")
    assert svc_after.data["avg_rating"] == 0.0
    assert svc_after.data["review_count"] == 0
