def test_admin_analytics_settings_and_schema(api_client, auth_client, admin_user, purchased_order):
    adm_client = auth_client(admin_user)

    # Self-delete blocked
    assert adm_client.delete(f"/api/admin/users/{admin_user.id}/").status_code == 400

    analytics = adm_client.get("/api/admin/analytics/")
    assert analytics.status_code == 200
    assert analytics.data["kpis"]["total_orders"] == 1
    assert analytics.data["kpis"]["total_revenue"] == 1050.0
    assert "5_star" in analytics.data["rating_distribution"]

    settings_get = adm_client.get("/api/admin/settings/")
    assert settings_get.status_code == 200
    assert "smtp_password" not in settings_get.data

    settings_patch = adm_client.patch(
        "/api/admin/settings/",
        {"site_name": "HomeSer Pro", "tax_rate": "7.50"},
        format="json",
    )
    assert settings_patch.status_code == 200
    assert settings_patch.data["site_name"] == "HomeSer Pro"

    assert adm_client.post("/api/admin/cache/clear/").status_code == 200

    health = api_client.get("/health/")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    schema = api_client.get("/api/schema/")
    assert schema.status_code == 200
