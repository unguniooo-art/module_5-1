"""
Tests for GET /api/auth/me endpoint.

Test coverage:
- Request with valid token
- Request without token (401)
- Request with invalid token (401)
- Request with expired token (401)
"""

import time
from datetime import timedelta

import pytest

from app.utils.security import create_access_token


class TestMeEndpoint:
    """Tests for the /me endpoint."""

    def test_me_with_valid_token(self, client, test_user_data, auth_headers):
        """
        GET /me with valid token should return current user data.
        """
        response = client.get("/api/auth/me", headers=auth_headers)

        assert response.status_code == 200
        data = response.json()
        assert data["username"] == test_user_data["username"]
        assert data["email"] == test_user_data["email"]
        assert "id" in data

    def test_me_returns_user_response(self, client, auth_headers):
        """
        GET /me response should match UserResponse schema.
        """
        response = client.get("/api/auth/me", headers=auth_headers)

        assert response.status_code == 200
        data = response.json()

        # Check required fields in UserResponse
        assert "id" in data
        assert "username" in data
        assert "email" in data
        assert isinstance(data["id"], int)
        assert isinstance(data["username"], str)
        assert isinstance(data["email"], str)

    def test_me_does_not_return_password(self, client, auth_headers):
        """
        GET /me should not return password or hashed_password.
        """
        response = client.get("/api/auth/me", headers=auth_headers)

        assert response.status_code == 200
        data = response.json()
        assert "password" not in data
        assert "hashed_password" not in data

    def test_me_without_token(self, client):
        """
        GET /me without token should return 401 or 403.
        """
        response = client.get("/api/auth/me")

        # HTTPBearer returns 403 when no credentials provided
        assert response.status_code in [401, 403]

    def test_me_with_invalid_token(self, client):
        """
        GET /me with invalid token should return 401.
        """
        headers = {"Authorization": "Bearer invalid_token_string"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401
        assert "Invalid" in response.json()["detail"]

    def test_me_with_malformed_token(self, client):
        """
        GET /me with malformed token should return 401.
        """
        headers = {"Authorization": "Bearer not.a.valid.jwt.token"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401

    def test_me_with_empty_bearer(self, client):
        """
        GET /me with empty bearer token should return 401 or 403.
        """
        headers = {"Authorization": "Bearer "}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code in [401, 403]

    def test_me_with_wrong_auth_scheme(self, client, auth_token):
        """
        GET /me with wrong auth scheme should return 401 or 403.
        """
        headers = {"Authorization": f"Basic {auth_token}"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code in [401, 403]

    def test_me_with_expired_token(self, client, test_user_data, create_test_user):
        """
        GET /me with expired token should return 401.
        """
        # Create a token that expires in 1 second
        expired_token = create_access_token(
            data={"sub": test_user_data["username"], "user_id": create_test_user["id"]},
            expires_delta=timedelta(seconds=1)
        )

        # Wait for token to expire
        time.sleep(2)

        headers = {"Authorization": f"Bearer {expired_token}"}
        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401

    def test_me_with_tampered_token(self, client, auth_token):
        """
        GET /me with tampered token should return 401.
        """
        # Tamper with the token
        tampered_token = auth_token[:-5] + "XXXXX"
        headers = {"Authorization": f"Bearer {tampered_token}"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401

    def test_me_with_token_for_deleted_user(self, client, db_session):
        """
        GET /me with token for non-existent user should return 401.
        """
        # Create a token with non-existent user_id
        fake_token = create_access_token(
            data={"sub": "nonexistent_user", "user_id": 99999}
        )
        headers = {"Authorization": f"Bearer {fake_token}"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401

    def test_me_with_token_missing_sub(self, client, create_test_user):
        """
        GET /me with token missing 'sub' claim should still work if user_id is present.
        """
        # Create a token with only user_id
        token = create_access_token(data={"user_id": create_test_user["id"]})
        headers = {"Authorization": f"Bearer {token}"}

        response = client.get("/api/auth/me", headers=headers)

        # Should work because user_id is present
        assert response.status_code == 200

    def test_me_with_token_missing_user_id(self, client, test_user_data, create_test_user):
        """
        GET /me with token missing 'user_id' claim should still work if sub is present.
        """
        # Create a token with only sub (username)
        token = create_access_token(data={"sub": test_user_data["username"]})
        headers = {"Authorization": f"Bearer {token}"}

        response = client.get("/api/auth/me", headers=headers)

        # Should work because username is present
        assert response.status_code == 200

    def test_me_with_token_missing_both_claims(self, client):
        """
        GET /me with token missing both 'sub' and 'user_id' should return 401.
        """
        # Create a token without user identification
        token = create_access_token(data={"some_other_claim": "value"})
        headers = {"Authorization": f"Bearer {token}"}

        response = client.get("/api/auth/me", headers=headers)

        assert response.status_code == 401

    def test_me_consistent_response(self, client, auth_headers, test_user_data):
        """
        Multiple calls to GET /me should return consistent data.
        """
        response1 = client.get("/api/auth/me", headers=auth_headers)
        response2 = client.get("/api/auth/me", headers=auth_headers)

        assert response1.status_code == 200
        assert response2.status_code == 200
        assert response1.json() == response2.json()
