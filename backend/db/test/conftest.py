"""
테스트용 DB 설정 및 fixture 모음
"""
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

# backend 디렉토리를 sys.path에 추가하여 app 모듈 import 가능하게 함
backend_path = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_path))

from app.database import Base
from app.models.user import User

# 테스트용 인메모리 SQLite DB 설정
TEST_DATABASE_URL = "sqlite:///:memory:"


@pytest.fixture(scope="function")
def engine():
    """테스트용 DB 엔진 생성"""
    engine = create_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,  # 인메모리 DB에서 동일한 연결 유지
    )
    # 테이블 생성
    Base.metadata.create_all(bind=engine)

    yield engine

    # 테스트 후 정리: 테이블 삭제
    Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def db_session(engine):
    """테스트용 DB 세션 생성

    각 테스트 함수마다 새로운 세션을 생성하고,
    테스트 완료 후 자동으로 롤백하여 독립성 보장
    """
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = Session()

    yield session

    # 테스트 후 정리: 세션 롤백 및 종료
    session.rollback()
    session.close()


@pytest.fixture
def sample_user_data():
    """테스트용 샘플 사용자 데이터"""
    return {
        "username": "testuser",
        "email": "testuser@example.com",
        "hashed_password": "hashedpassword123"
    }


@pytest.fixture
def created_user(db_session, sample_user_data):
    """테스트용 사용자 생성 fixture"""
    user = User(
        username=sample_user_data["username"],
        email=sample_user_data["email"],
        hashed_password=sample_user_data["hashed_password"]
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user
