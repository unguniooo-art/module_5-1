"""
Authentication dependencies for FastAPI routes.
"""

from typing import Optional

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.database import get_db
from app.crud.user import get_user_by_username, get_user_by_id
from app.models.user import User
from app.utils.security import verify_token

# HTTPBearer 스키마 - Authorization 헤더에서 Bearer 토큰 추출
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    현재 인증된 사용자를 반환하는 의존성 함수.

    Authorization 헤더에서 Bearer 토큰을 추출하고,
    토큰을 검증한 후 해당 사용자를 DB에서 조회하여 반환합니다.

    Args:
        credentials: HTTPBearer에서 추출한 인증 정보
        db: 데이터베이스 세션

    Returns:
        User 모델 인스턴스

    Raises:
        HTTPException(401): 토큰이 유효하지 않거나 사용자를 찾을 수 없는 경우
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    # 토큰 추출
    token = credentials.credentials

    # 토큰 검증
    payload = verify_token(token)
    if payload is None:
        raise credentials_exception

    # 페이로드에서 사용자 정보 추출
    username: Optional[str] = payload.get("sub")
    user_id: Optional[int] = payload.get("user_id")

    if username is None and user_id is None:
        raise credentials_exception

    # DB에서 사용자 조회
    user: Optional[User] = None

    # user_id가 있으면 우선 사용
    if user_id is not None:
        user = get_user_by_id(db, user_id)

    # user_id로 찾지 못했으면 username으로 시도
    if user is None and username is not None:
        user = get_user_by_username(db, username)

    if user is None:
        raise credentials_exception

    return user
