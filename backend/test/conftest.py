"""
Backend API test configuration and fixtures.

This module provides:
- Test database setup with SQLite in-memory
- FastAPI TestClient fixture
- Database session fixtures with automatic cleanup
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

# Test database configuration - use in-memory SQLite
TEST_DATABASE_URL = "sqlite:///:memory:"

test_engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,  # Required for in-memory SQLite with multiple connections
)

TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    """Override database dependency for testing."""
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


# Override the database dependency
app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="function")
def db_session():
    """
    Create a fresh database session for each test.

    - Creates all tables before the test
    - Yields the session for use in the test
    - Drops all tables after the test completes
    """
    # Create tables
    Base.metadata.create_all(bind=test_engine)

    # Create session
    db = TestSessionLocal()

    try:
        yield db
    finally:
        db.close()
        # Clean up - drop all tables
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(scope="function")
def client():
    """
    Create a TestClient instance with a fresh database for each test.

    The client is configured to use the test database session.
    """
    # Create tables
    Base.metadata.create_all(bind=test_engine)

    # Create TestClient without context manager (for compatibility)
    test_client = TestClient(app)

    yield test_client

    # Clean up
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def test_user_data():
    """Sample user data for testing."""
    return {
        "username": "testuser",
        "email": "testuser@example.com",
        "password": "TestPassword123!"
    }


@pytest.fixture
def create_test_user(client, test_user_data):
    """
    Create a test user and return the response data.

    Returns a dict with user data including id.
    """
    response = client.post("/api/auth/register", json=test_user_data)
    assert response.status_code == 201
    return response.json()


@pytest.fixture
def auth_token(client, test_user_data, create_test_user):
    """
    Create a test user, login, and return the auth token.

    Returns the access token string.
    """
    login_data = {
        "username_or_email": test_user_data["username"],
        "password": test_user_data["password"]
    }
    response = client.post("/api/auth/login", json=login_data)
    assert response.status_code == 200
    return response.json()["access_token"]


@pytest.fixture
def auth_headers(auth_token):
    """
    Return authorization headers with the test user's token.
    """
    return {"Authorization": f"Bearer {auth_token}"}
