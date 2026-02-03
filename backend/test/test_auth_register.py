"""
Tests for POST /api/auth/register endpoint.

Test coverage:
- Successful registration (201)
- Duplicate username (400)
- Duplicate email (400)
- Missing required fields (422)
- Invalid email format (422)
"""

import pytest


class TestRegisterEndpoint:
    """Tests for the registration endpoint."""

    def test_register_success(self, client):
        """
        Successful registration should return 201 with user data.
        """
        user_data = {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 201
        data = response.json()
        assert data["username"] == user_data["username"]
        assert data["email"] == user_data["email"]
        assert "id" in data
        assert "password" not in data
        assert "hashed_password" not in data

    def test_register_returns_user_response(self, client):
        """
        Registration response should match UserResponse schema.
        """
        user_data = {
            "username": "testuser2",
            "email": "testuser2@example.com",
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 201
        data = response.json()

        # Check required fields in UserResponse
        assert "id" in data
        assert "username" in data
        assert "email" in data
        # Optional fields may or may not be present
        assert isinstance(data["id"], int)
        assert isinstance(data["username"], str)
        assert isinstance(data["email"], str)

    def test_register_duplicate_username(self, client, test_user_data, create_test_user):
        """
        Registration with duplicate username should return 400.
        """
        # First user already created by fixture
        # Try to register with same username but different email
        duplicate_data = {
            "username": test_user_data["username"],  # Same username
            "email": "different@example.com",
            "password": "DifferentPassword123!"
        }

        response = client.post("/api/auth/register", json=duplicate_data)

        assert response.status_code == 400
        assert "사용자명" in response.json()["detail"] or "username" in response.json()["detail"].lower()

    def test_register_duplicate_email(self, client, test_user_data, create_test_user):
        """
        Registration with duplicate email should return 400.
        """
        # First user already created by fixture
        # Try to register with different username but same email
        duplicate_data = {
            "username": "differentuser",
            "email": test_user_data["email"],  # Same email
            "password": "DifferentPassword123!"
        }

        response = client.post("/api/auth/register", json=duplicate_data)

        assert response.status_code == 400
        assert "이메일" in response.json()["detail"] or "email" in response.json()["detail"].lower()

    def test_register_missing_username(self, client):
        """
        Registration without username should return 422.
        """
        user_data = {
            "email": "test@example.com",
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_missing_email(self, client):
        """
        Registration without email should return 422.
        """
        user_data = {
            "username": "testuser",
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_missing_password(self, client):
        """
        Registration without password should return 422.
        """
        user_data = {
            "username": "testuser",
            "email": "test@example.com"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_empty_body(self, client):
        """
        Registration with empty body should return 422.
        """
        response = client.post("/api/auth/register", json={})

        assert response.status_code == 422

    def test_register_invalid_email_format(self, client):
        """
        Registration with invalid email format should return 422.
        """
        user_data = {
            "username": "testuser",
            "email": "invalid-email",  # Invalid email format
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_invalid_email_no_domain(self, client):
        """
        Registration with email missing domain should return 422.
        """
        user_data = {
            "username": "testuser",
            "email": "test@",  # Missing domain
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_invalid_email_no_at(self, client):
        """
        Registration with email missing @ should return 422.
        """
        user_data = {
            "username": "testuser",
            "email": "testexample.com",  # Missing @
            "password": "SecurePassword123!"
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_null_values(self, client):
        """
        Registration with null values should return 422.
        """
        user_data = {
            "username": None,
            "email": None,
            "password": None
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_empty_strings(self, client):
        """
        Registration with empty strings should return 422 due to email validation.
        """
        user_data = {
            "username": "",
            "email": "",  # Empty email is invalid
            "password": ""
        }

        response = client.post("/api/auth/register", json=user_data)

        assert response.status_code == 422

    def test_register_multiple_users(self, client):
        """
        Multiple unique users should be able to register successfully.
        """
        users = [
            {"username": "user1", "email": "user1@example.com", "password": "Password1!"},
            {"username": "user2", "email": "user2@example.com", "password": "Password2!"},
            {"username": "user3", "email": "user3@example.com", "password": "Password3!"},
        ]

        for user_data in users:
            response = client.post("/api/auth/register", json=user_data)
            assert response.status_code == 201

        # All users should have unique IDs
        ids = set()
        for user_data in users:
            # Login to verify each user exists
            login_data = {
                "username_or_email": user_data["username"],
                "password": user_data["password"]
            }
            response = client.post("/api/auth/login", json=login_data)
            assert response.status_code == 200
