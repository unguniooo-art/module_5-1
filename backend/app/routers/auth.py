from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.user import UserCreate, UserResponse, LoginRequest, TokenResponse
from app.crud.user import get_user_by_email, get_user_by_username, create_user
from app.models.user import User
from app.utils.security import hash_password, verify_password, create_access_token
from app.utils.dependencies import get_current_user

router = APIRouter()


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    """
    회원가입 엔드포인트

    - 이메일/username 중복 검사
    - 비밀번호 해싱 후 사용자 생성
    - 201 상태코드와 UserResponse 반환
    """
    # 이메일 중복 검사
    existing_email = get_user_by_email(db, user.email)
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이미 등록된 이메일입니다."
        )

    # username 중복 검사
    existing_username = get_user_by_username(db, user.username)
    if existing_username:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="이미 사용 중인 사용자명입니다."
        )

    # 비밀번호 해싱
    hashed_password = hash_password(user.password)

    # 사용자 생성
    db_user = create_user(
        db=db,
        username=user.username,
        email=user.email,
        hashed_password=hashed_password
    )

    return db_user


@router.post("/login", response_model=TokenResponse)
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    """
    로그인 엔드포인트

    - username 또는 email로 사용자 찾기
    - 비밀번호 검증
    - JWT 토큰 발급
    """
    # username 또는 email로 사용자 찾기
    user = get_user_by_username(db, login_data.username_or_email)
    if not user:
        user = get_user_by_email(db, login_data.username_or_email)

    # 사용자가 존재하지 않거나 비밀번호가 틀린 경우
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # JWT 토큰 생성
    access_token = create_access_token(
        data={"sub": user.username, "user_id": user.id}
    )

    return TokenResponse(access_token=access_token, token_type="bearer")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """
    현재 로그인한 사용자 정보 조회 엔드포인트

    - Authorization 헤더에 Bearer 토큰 필요
    - 유효한 토큰이면 현재 사용자 정보 반환
    - 유효하지 않으면 401 Unauthorized 반환
    """
    return current_user
