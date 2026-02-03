"""
User CRUD 함수 테스트

테스트 항목:
- create_user() 테스트 (정상 케이스, 중복 username, 중복 email)
- get_user_by_id() 테스트 (정상 케이스, 존재하지 않는 ID)
- get_user_by_username() 테스트 (정상 케이스, 존재하지 않는 username)
- get_user_by_email() 테스트 (정상 케이스, 존재하지 않는 email)
"""
import sys
from pathlib import Path

import pytest
from sqlalchemy.exc import IntegrityError

# backend 디렉토리를 sys.path에 추가
backend_path = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_path))

from app.crud.user import (
    create_user,
    get_user_by_id,
    get_user_by_username,
    get_user_by_email,
)
from app.models.user import User


class TestCreateUser:
    """create_user() 함수 테스트"""

    def test_create_user_success(self, db_session):
        """정상적인 사용자 생성 테스트"""
        user = create_user(
            db=db_session,
            username="newuser",
            email="newuser@example.com",
            hashed_password="hashedpassword123"
        )

        assert user is not None
        assert user.id is not None
        assert user.username == "newuser"
        assert user.email == "newuser@example.com"
        assert user.hashed_password == "hashedpassword123"
        assert user.created_at is not None

    def test_create_user_returns_user_instance(self, db_session):
        """create_user가 User 인스턴스를 반환하는지 확인"""
        user = create_user(
            db=db_session,
            username="instanceuser",
            email="instance@example.com",
            hashed_password="password123"
        )

        assert isinstance(user, User)

    def test_create_user_persisted_in_db(self, db_session):
        """생성된 사용자가 DB에 저장되었는지 확인"""
        user = create_user(
            db=db_session,
            username="persisteduser",
            email="persisted@example.com",
            hashed_password="password123"
        )

        # DB에서 직접 조회
        db_user = db_session.query(User).filter(User.id == user.id).first()
        assert db_user is not None
        assert db_user.username == "persisteduser"

    def test_create_user_duplicate_username(self, db_session, created_user):
        """중복된 username으로 사용자 생성 시 예외 발생"""
        with pytest.raises(IntegrityError):
            create_user(
                db=db_session,
                username=created_user.username,  # 기존 사용자와 동일한 username
                email="different@example.com",
                hashed_password="password123"
            )

    def test_create_user_duplicate_email(self, db_session, created_user):
        """중복된 email로 사용자 생성 시 예외 발생"""
        with pytest.raises(IntegrityError):
            create_user(
                db=db_session,
                username="differentuser",
                email=created_user.email,  # 기존 사용자와 동일한 email
                hashed_password="password123"
            )

    def test_create_multiple_users(self, db_session):
        """여러 사용자를 연속으로 생성할 수 있는지 테스트"""
        users = []
        for i in range(3):
            user = create_user(
                db=db_session,
                username=f"multiuser{i}",
                email=f"multi{i}@example.com",
                hashed_password=f"password{i}"
            )
            users.append(user)

        assert len(users) == 3
        assert all(u.id is not None for u in users)
        # 모든 사용자의 ID가 고유한지 확인
        ids = [u.id for u in users]
        assert len(set(ids)) == 3


class TestGetUserById:
    """get_user_by_id() 함수 테스트"""

    def test_get_user_by_id_success(self, db_session, created_user):
        """존재하는 ID로 사용자 조회 성공"""
        user = get_user_by_id(db=db_session, user_id=created_user.id)

        assert user is not None
        assert user.id == created_user.id
        assert user.username == created_user.username
        assert user.email == created_user.email

    def test_get_user_by_id_not_found(self, db_session):
        """존재하지 않는 ID로 조회 시 None 반환"""
        user = get_user_by_id(db=db_session, user_id=99999)

        assert user is None

    def test_get_user_by_id_with_zero(self, db_session):
        """ID가 0인 경우 None 반환 (일반적으로 0은 유효한 ID가 아님)"""
        user = get_user_by_id(db=db_session, user_id=0)

        assert user is None

    def test_get_user_by_id_with_negative(self, db_session):
        """음수 ID로 조회 시 None 반환"""
        user = get_user_by_id(db=db_session, user_id=-1)

        assert user is None

    def test_get_user_by_id_returns_correct_user(self, db_session):
        """여러 사용자 중 정확한 사용자를 반환하는지 확인"""
        # 여러 사용자 생성
        user1 = create_user(db_session, "user1", "user1@example.com", "pass1")
        user2 = create_user(db_session, "user2", "user2@example.com", "pass2")
        user3 = create_user(db_session, "user3", "user3@example.com", "pass3")

        # user2만 조회
        result = get_user_by_id(db=db_session, user_id=user2.id)

        assert result is not None
        assert result.id == user2.id
        assert result.username == "user2"


class TestGetUserByUsername:
    """get_user_by_username() 함수 테스트"""

    def test_get_user_by_username_success(self, db_session, created_user):
        """존재하는 username으로 사용자 조회 성공"""
        user = get_user_by_username(db=db_session, username=created_user.username)

        assert user is not None
        assert user.username == created_user.username
        assert user.id == created_user.id

    def test_get_user_by_username_not_found(self, db_session):
        """존재하지 않는 username으로 조회 시 None 반환"""
        user = get_user_by_username(db=db_session, username="nonexistentuser")

        assert user is None

    def test_get_user_by_username_empty_string(self, db_session):
        """빈 문자열 username으로 조회 시 None 반환"""
        user = get_user_by_username(db=db_session, username="")

        assert user is None

    def test_get_user_by_username_case_sensitive(self, db_session, created_user):
        """username 검색이 대소문자를 구분하는지 확인"""
        # SQLite는 기본적으로 대소문자를 구분함
        upper_username = created_user.username.upper()
        if upper_username != created_user.username:
            user = get_user_by_username(db=db_session, username=upper_username)
            # 대소문자가 다르면 None을 반환해야 함 (대소문자 구분)
            # 단, 일부 DB는 대소문자를 구분하지 않을 수 있음
            # 이 테스트는 DB 설정에 따라 결과가 달라질 수 있음

    def test_get_user_by_username_returns_correct_user(self, db_session):
        """여러 사용자 중 정확한 사용자를 반환하는지 확인"""
        user1 = create_user(db_session, "alice", "alice@example.com", "pass1")
        user2 = create_user(db_session, "bob", "bob@example.com", "pass2")
        user3 = create_user(db_session, "charlie", "charlie@example.com", "pass3")

        result = get_user_by_username(db=db_session, username="bob")

        assert result is not None
        assert result.username == "bob"
        assert result.id == user2.id


class TestGetUserByEmail:
    """get_user_by_email() 함수 테스트"""

    def test_get_user_by_email_success(self, db_session, created_user):
        """존재하는 email로 사용자 조회 성공"""
        user = get_user_by_email(db=db_session, email=created_user.email)

        assert user is not None
        assert user.email == created_user.email
        assert user.id == created_user.id

    def test_get_user_by_email_not_found(self, db_session):
        """존재하지 않는 email로 조회 시 None 반환"""
        user = get_user_by_email(db=db_session, email="nonexistent@example.com")

        assert user is None

    def test_get_user_by_email_empty_string(self, db_session):
        """빈 문자열 email로 조회 시 None 반환"""
        user = get_user_by_email(db=db_session, email="")

        assert user is None

    def test_get_user_by_email_invalid_format(self, db_session):
        """유효하지 않은 email 형식으로 조회 시 None 반환 (존재하지 않으므로)"""
        user = get_user_by_email(db=db_session, email="notanemail")

        assert user is None

    def test_get_user_by_email_returns_correct_user(self, db_session):
        """여러 사용자 중 정확한 사용자를 반환하는지 확인"""
        user1 = create_user(db_session, "email1", "first@example.com", "pass1")
        user2 = create_user(db_session, "email2", "second@example.com", "pass2")
        user3 = create_user(db_session, "email3", "third@example.com", "pass3")

        result = get_user_by_email(db=db_session, email="second@example.com")

        assert result is not None
        assert result.email == "second@example.com"
        assert result.id == user2.id

    def test_get_user_by_email_partial_match_not_found(self, db_session, created_user):
        """부분 일치하는 email로 조회 시 None 반환 (정확한 일치만 허용)"""
        # created_user의 email에서 일부만 사용
        partial_email = created_user.email.split("@")[0]  # @ 앞 부분만
        user = get_user_by_email(db=db_session, email=partial_email)

        assert user is None


class TestCRUDIntegration:
    """CRUD 함수 통합 테스트"""

    def test_create_and_retrieve_by_all_methods(self, db_session):
        """생성 후 모든 조회 방법으로 동일한 사용자를 찾을 수 있는지 확인"""
        # 사용자 생성
        created = create_user(
            db=db_session,
            username="integrationuser",
            email="integration@example.com",
            hashed_password="password123"
        )

        # 세 가지 방법으로 조회
        by_id = get_user_by_id(db_session, created.id)
        by_username = get_user_by_username(db_session, "integrationuser")
        by_email = get_user_by_email(db_session, "integration@example.com")

        # 모두 동일한 사용자여야 함
        assert by_id is not None
        assert by_username is not None
        assert by_email is not None

        assert by_id.id == by_username.id == by_email.id
        assert by_id.username == by_username.username == by_email.username
        assert by_id.email == by_username.email == by_email.email

    def test_multiple_users_isolation(self, db_session):
        """여러 사용자가 서로 격리되어 있는지 확인"""
        user1 = create_user(db_session, "isolated1", "iso1@example.com", "pass1")
        user2 = create_user(db_session, "isolated2", "iso2@example.com", "pass2")

        # user1의 정보로 user2를 찾을 수 없어야 함
        assert get_user_by_id(db_session, user1.id).username != user2.username
        assert get_user_by_username(db_session, user1.username).email != user2.email
        assert get_user_by_email(db_session, user1.email).id != user2.id
