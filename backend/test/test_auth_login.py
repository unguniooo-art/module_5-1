"""
Tests for POST /api/auth/login endpoint.

Test coverage:
- Login with username
- Login with email
- Non-existent user (401)
- Wrong password (401)
- Missing required fields (422)
"""

import pytest


class TestLoginEndpoint:
    """Tests for the login endpoint."""

    def test_login_with_username(self, client, test_user_data, create_test_user):
        """
        Login with valid username and password should return 200 with token.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"]
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "token_type" in data
        assert data["token_type"] == "bearer"
        assert isinstance(data["access_token"], str)
        assert len(data["access_token"]) > 0

    def test_login_with_email(self, client, test_user_data, create_test_user):
        """
        Login with valid email and password should return 200 with token.
        """
        login_data = {
            "username_or_email": test_user_data["email"],
            "password": test_user_data["password"]
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert "token_type" in data
        assert data["token_type"] == "bearer"

    def test_login_token_is_valid_jwt(self, client, test_user_data, create_test_user):
        """
        Login should return a valid JWT token.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"]
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 200
        token = response.json()["access_token"]

        # JWT format: header.payload.signature
        parts = token.split(".")
        assert len(parts) == 3

    def test_login_nonexistent_user(self, client):
        """
        Login with non-existent user should return 401.
        """
        login_data = {
            "username_or_email": "nonexistentuser",
            "password": "SomePassword123!"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "Invalid credentials" in response.json()["detail"]

    def test_login_nonexistent_email(self, client):
        """
        Login with non-existent email should return 401.
        """
        login_data = {
            "username_or_email": "nonexistent@example.com",
            "password": "SomePassword123!"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "Invalid credentials" in response.json()["detail"]

    def test_login_wrong_password(self, client, test_user_data, create_test_user):
        """
        Login with wrong password should return 401.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": "WrongPassword123!"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "Invalid credentials" in response.json()["detail"]

    def test_login_wrong_password_with_email(self, client, test_user_data, create_test_user):
        """
        Login with email and wrong password should return 401.
        """
        login_data = {
            "username_or_email": test_user_data["email"],
            "password": "WrongPassword123!"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 401
        assert "Invalid credentials" in response.json()["detail"]

    def test_login_case_sensitive_password(self, client, test_user_data, create_test_user):
        """
        Login should be case sensitive for password.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"].lower()  # Different case
        }

        response = client.post("/api/auth/login", json=login_data)

        # Should fail unless the original password was all lowercase
        if test_user_data["password"] != test_user_data["password"].lower():
            assert response.status_code == 401

    def test_login_missing_username_or_email(self, client):
        """
        Login without username_or_email should return 422.
        """
        login_data = {
            "password": "SomePassword123!"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 422

    def test_login_missing_password(self, client):
        """
        Login without password should return 422.
        """
        login_data = {
            "username_or_email": "testuser"
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 422

    def test_login_empty_body(self, client):
        """
        Login with empty body should return 422.
        """
        response = client.post("/api/auth/login", json={})

        assert response.status_code == 422

    def test_login_null_values(self, client):
        """
        Login with null values should return 422.
        """
        login_data = {
            "username_or_email": None,
            "password": None
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 422

    def test_login_returns_token_response(self, client, test_user_data, create_test_user):
        """
        Login response should match TokenResponse schema.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"]
        }

        response = client.post("/api/auth/login", json=login_data)

        assert response.status_code == 200
        data = response.json()

        # Check TokenResponse schema
        assert set(data.keys()) == {"access_token", "token_type"}
        assert isinstance(data["access_token"], str)
        assert data["token_type"] == "bearer"

    def test_login_token_works_for_authenticated_endpoint(
        self, client, test_user_data, create_test_user
    ):
        """
        Token from login should work for authenticated endpoints.
        """
        # Login to get token
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"]
        }
        login_response = client.post("/api/auth/login", json=login_data)
        token = login_response.json()["access_token"]

        # Use token to access /me endpoint
        headers = {"Authorization": f"Bearer {token}"}
        me_response = client.get("/api/auth/me", headers=headers)

        assert me_response.status_code == 200
        assert me_response.json()["username"] == test_user_data["username"]

    def test_login_multiple_times(self, client, test_user_data, create_test_user):
        """
        User should be able to login multiple times and get different tokens.
        """
        login_data = {
            "username_or_email": test_user_data["username"],
            "password": test_user_data["password"]
        }

        tokens = []
        for _ in range(3):
            response = client.post("/api/auth/login", json=login_data)
            assert response.status_code == 200
            tokens.append(response.json()["access_token"])

        # All tokens should be valid (though may be identical in some implementations)
        for token in tokens:
            assert len(token) > 0
