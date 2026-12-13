import re

from django.core import mail


def test_register_login_refresh_and_logout_flow(db, api_client):
    reg_res = api_client.post(
        "/api/auth/register/",
        {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": "ValidPassword123!",
            "password_confirm": "ValidPassword123!",
            "first_name": "New",
            "last_name": "User",
        },
        format="json",
    )
    assert reg_res.status_code == 201
    assert "access" in reg_res.data and "refresh" in reg_res.data
    assert reg_res.data["user"]["role"] == "customer"
    assert len(mail.outbox) == 1

    # Login by email
    email_login = api_client.post(
        "/api/auth/login/",
        {"username": "newuser@example.com", "password": "ValidPassword123!"},
        format="json",
    )
    assert email_login.status_code == 200
    assert "access" in email_login.data

    # Login by username
    username_login = api_client.post(
        "/api/auth/login/",
        {"username": "newuser", "password": "ValidPassword123!"},
        format="json",
    )
    assert username_login.status_code == 200
    refresh_token = username_login.data["refresh"]

    # Refresh rotates tokens
    refresh_res = api_client.post(
        "/api/auth/token/refresh/",
        {"refresh": refresh_token},
        format="json",
    )
    assert refresh_res.status_code == 200
    new_refresh = refresh_res.data["refresh"]
    assert new_refresh != refresh_token

    # Logout blacklists refresh token
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {refresh_res.data['access']}")
    logout_res = api_client.post("/api/auth/logout/", {"refresh": new_refresh}, format="json")
    assert logout_res.status_code == 200

    reused = api_client.post("/api/auth/token/refresh/", {"refresh": new_refresh}, format="json")
    assert reused.status_code == 401


def test_profile_and_change_password(auth_client, customer):
    client = auth_client(customer)

    res = client.get("/api/profile/")
    assert res.status_code == 200
    assert res.data["user"]["email"] == customer.email

    patch_res = client.patch(
        "/api/profile/",
        {"first_name": "Updated", "bio": "Clean bio", "phone": "01811111111"},
        format="json",
    )
    assert patch_res.status_code == 200
    assert patch_res.data["user"]["first_name"] == "Updated"
    assert patch_res.data["bio"] == "Clean bio"

    pw_res = client.post(
        "/api/auth/change-password/",
        {
            "current_password": "StrongPass123!",
            "new_password": "NewPassword456!",
            "confirm_password": "NewPassword456!",
        },
        format="json",
    )
    assert pw_res.status_code == 200

    customer.refresh_from_db()
    assert customer.check_password("NewPassword456!")


def test_password_reset_does_not_enumerate_and_validates(api_client, customer):
    # Unknown email returns generic 200
    unknown_res = api_client.post(
        "/api/auth/password-reset/",
        {"email": "nonexistent@example.com"},
        format="json",
    )
    assert unknown_res.status_code == 200
    assert len(mail.outbox) == 0

    known_res = api_client.post(
        "/api/auth/password-reset/",
        {"email": customer.email},
        format="json",
    )
    assert known_res.status_code == 200
    assert len(mail.outbox) == 1

    match = re.search(r"/reset-password/([^/]+)/([^\s\"'<]+)", mail.outbox[0].body)
    assert match is not None
    uidb64, token = match.groups()

    val_res = api_client.post(
        "/api/auth/password-reset/validate/",
        {"uidb64": uidb64, "token": token},
        format="json",
    )
    assert val_res.status_code == 200
    assert val_res.data["valid"] is True

    confirm_res = api_client.post(
        "/api/auth/password-reset/confirm/",
        {
            "uidb64": uidb64,
            "token": token,
            "new_password": "ResetPassword789!",
            "confirm_password": "ResetPassword789!",
        },
        format="json",
    )
    assert confirm_res.status_code == 200
    customer.refresh_from_db()
    assert customer.check_password("ResetPassword789!")
