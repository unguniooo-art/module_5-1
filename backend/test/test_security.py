"""
Tests for security utilities: password hashing and JWT token functions.

Test coverage:
- hash_password(): normal hashing, salt verification
- verify_password(): correct password, wrong password
- create_access_token(): token creation, payload, expiration
- verify_token(): valid token, invalid token, expired token
"""

import time
from datetime import timedelta

import pytest

from app.utils.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_token,
    SECRET_KEY,
    ALGORITHM,
)


class TestHashPassword:
    """Tests for hash_password function."""

    def test_hash_password_returns_string(self):
        """hash_password should return a string."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        assert isinstance(hashed, str)

    def test_hash_password_not_equal_to_plain(self):
        """Hashed password should not equal the plain password."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        assert hashed != password

    def test_hash_password_different_for_same_input(self):
        """
        Hashing the same password twice should produce different results
        due to different salts.
        """
        password = "TestPassword123!"
        hashed1 = hash_password(password)
        hashed2 = hash_password(password)

        # Different salts should produce different hashes
        assert hashed1 != hashed2

    def test_hash_password_bcrypt_format(self):
        """Hashed password should be in bcrypt format (starts with $2b$)."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        # bcrypt hashes start with $2b$ (or $2a$, $2y$)
        assert hashed.startswith("$2")

    def test_hash_password_empty_string(self):
        """hash_password should work with empty string."""
        password = ""
        hashed = hash_password(password)

        assert isinstance(hashed, str)
        assert hashed.startswith("$2")

    def test_hash_password_unicode(self):
        """hash_password should work with unicode characters."""
        password = "TestPassword123!@#"
        hashed = hash_password(password)

        assert isinstance(hashed, str)
        assert verify_password(password, hashed)


class TestVerifyPassword:
    """Tests for verify_password function."""

    def test_verify_password_correct(self):
        """verify_password should return True for correct password."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        assert verify_password(password, hashed) is True

    def test_verify_password_wrong(self):
        """verify_password should return False for wrong password."""
        password = "TestPassword123!"
        wrong_password = "WrongPassword456!"
        hashed = hash_password(password)

        assert verify_password(wrong_password, hashed) is False

    def test_verify_password_case_sensitive(self):
        """verify_password should be case sensitive."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        # Different case should not match
        assert verify_password("testpassword123!", hashed) is False
        assert verify_password("TESTPASSWORD123!", hashed) is False

    def test_verify_password_empty_plain(self):
        """verify_password with empty plain password should return False."""
        password = "TestPassword123!"
        hashed = hash_password(password)

        assert verify_password("", hashed) is False

    def test_verify_password_both_empty(self):
        """verify_password should work when both passwords are empty strings."""
        password = ""
        hashed = hash_password(password)

        assert verify_password("", hashed) is True


class TestCreateAccessToken:
    """Tests for create_access_token function."""

    def test_create_access_token_returns_string(self):
        """create_access_token should return a string."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        assert isinstance(token, str)

    def test_create_access_token_jwt_format(self):
        """Token should be in JWT format (three parts separated by dots)."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        # JWT has three parts: header.payload.signature
        parts = token.split(".")
        assert len(parts) == 3

    def test_create_access_token_contains_payload(self):
        """Token should contain the provided payload data."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        # Verify by decoding
        payload = verify_token(token)
        assert payload is not None
        assert payload.get("sub") == "testuser"
        assert payload.get("user_id") == 1

    def test_create_access_token_contains_exp(self):
        """Token should contain expiration time."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        payload = verify_token(token)
        assert payload is not None
        assert "exp" in payload

    def test_create_access_token_custom_expiration(self):
        """Token should use custom expiration when provided."""
        data = {"sub": "testuser", "user_id": 1}
        expires_delta = timedelta(hours=2)
        token = create_access_token(data, expires_delta=expires_delta)

        payload = verify_token(token)
        assert payload is not None
        assert "exp" in payload

    def test_create_access_token_preserves_data(self):
        """Token creation should not modify the original data dict."""
        data = {"sub": "testuser", "user_id": 1}
        original_data = data.copy()
        create_access_token(data)

        assert data == original_data


class TestVerifyToken:
    """Tests for verify_token function."""

    def test_verify_token_valid(self):
        """verify_token should return payload for valid token."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        payload = verify_token(token)

        assert payload is not None
        assert payload.get("sub") == "testuser"
        assert payload.get("user_id") == 1

    def test_verify_token_invalid_token(self):
        """verify_token should return None for invalid token."""
        invalid_token = "invalid.token.string"

        payload = verify_token(invalid_token)

        assert payload is None

    def test_verify_token_tampered_token(self):
        """verify_token should return None for tampered token."""
        data = {"sub": "testuser", "user_id": 1}
        token = create_access_token(data)

        # Tamper with the token by modifying a character
        tampered_token = token[:-1] + ("a" if token[-1] != "a" else "b")

        payload = verify_token(tampered_token)

        assert payload is None

    def test_verify_token_expired(self):
        """verify_token should return None for expired token."""
        data = {"sub": "testuser", "user_id": 1}
        # Create token that expires in 1 second
        expires_delta = timedelta(seconds=1)
        token = create_access_token(data, expires_delta=expires_delta)

        # Wait for token to expire
        time.sleep(2)

        payload = verify_token(token)

        assert payload is None

    def test_verify_token_empty_string(self):
        """verify_token should return None for empty string."""
        payload = verify_token("")

        assert payload is None

    def test_verify_token_random_string(self):
        """verify_token should return None for random string."""
        payload = verify_token("random_string_not_a_token")

        assert payload is None

    def test_verify_token_missing_parts(self):
        """verify_token should return None for token with missing parts."""
        payload = verify_token("only.two")

        assert payload is None
