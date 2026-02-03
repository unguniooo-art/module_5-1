# TODO List

프로젝트 작업 목록을 feature 단위로 관리합니다.

---

## Feature 1: User 모델 및 데이터베이스 설정

### DB
- [ ] User 테이블 모델 생성 (SQLAlchemy)
  - [ ] id (Primary Key)
  - [ ] username (Unique, Not Null)
  - [ ] email (Unique, Not Null)
  - [ ] hashed_password (Not Null)
  - [ ] created_at (Timestamp)
  - [ ] updated_at (Timestamp)
- [ ] User CRUD 함수 구현
  - [ ] create_user (회원 생성)
  - [ ] get_user_by_username (username으로 조회)
  - [ ] get_user_by_email (email로 조회)
  - [ ] get_user_by_id (id로 조회)

### BE
- [ ] 비밀번호 해싱 유틸리티 함수 구현
  - [ ] hash_password (bcrypt 사용)
  - [ ] verify_password (비밀번호 검증)

### FE
- [ ] (해당 없음)

---

## Feature 2: 회원가입 기능

### DB
- [ ] (Feature 1에서 완료)

### BE
- [ ] 회원가입 Pydantic 스키마 생성
  - [ ] UserCreate (요청 스키마)
  - [ ] UserResponse (응답 스키마)
- [ ] 회원가입 API 엔드포인트 구현
  - [ ] POST /api/auth/register
  - [ ] 이메일/username 중복 검사
  - [ ] 비밀번호 해싱 처리
  - [ ] 유저 생성 및 응답
- [ ] 회원가입 API 테스트 작성

### FE
- [ ] 회원가입 페이지 생성 (/register)
- [ ] 회원가입 폼 컴포넌트 구현
  - [ ] username 입력 필드
  - [ ] email 입력 필드
  - [ ] password 입력 필드
  - [ ] password 확인 필드
  - [ ] 제출 버튼
- [ ] 회원가입 API 호출 로직 구현
- [ ] 폼 유효성 검사 (클라이언트 사이드)
- [ ] 에러 처리 및 사용자 피드백 UI

---

## Feature 3: 로그인 기능

### DB
- [ ] (Feature 1에서 완료)

### BE
- [ ] JWT 토큰 생성/검증 유틸리티 구현
  - [ ] create_access_token
  - [ ] verify_token
- [ ] 로그인 Pydantic 스키마 생성
  - [ ] LoginRequest (username/email, password)
  - [ ] TokenResponse (access_token, token_type)
- [ ] 로그인 API 엔드포인트 구현
  - [ ] POST /api/auth/login
  - [ ] 사용자 인증 (username/email + password 검증)
  - [ ] JWT 토큰 발급
- [ ] 로그인 API 테스트 작성

### FE
- [ ] 로그인 페이지 생성 (/login)
- [ ] 로그인 폼 컴포넌트 구현
  - [ ] username/email 입력 필드
  - [ ] password 입력 필드
  - [ ] 로그인 버튼
  - [ ] 회원가입 링크
- [ ] 로그인 API 호출 로직 구현
- [ ] JWT 토큰 저장 (localStorage/cookie)
- [ ] 에러 처리 및 사용자 피드백 UI

---

## Feature 4: 인증/인가 (Auth Middleware)

### DB
- [ ] (해당 없음)

### BE
- [ ] JWT 인증 미들웨어 구현
  - [ ] get_current_user (토큰에서 사용자 정보 추출)
  - [ ] require_auth (인증 필수 데코레이터)
- [ ] 보호된 엔드포인트 예제 구현
  - [ ] GET /api/auth/me (현재 로그인한 사용자 정보)
- [ ] 로그아웃 처리 (필요시)

### FE
- [ ] 인증 상태 관리 구현
  - [ ] AuthContext 또는 전역 상태 설정
  - [ ] 토큰 자동 갱신 로직 (선택)
- [ ] 보호된 페이지 라우팅 처리
  - [ ] 미인증 시 로그인 페이지로 리다이렉트
- [ ] 로그아웃 기능 구현
  - [ ] 로그아웃 버튼
  - [ ] 토큰 삭제 및 상태 초기화
- [ ] 네비게이션 바에 로그인/로그아웃 버튼 표시

---

## 작업 순서 (권장)

1. **DB 작업**: Feature 1 (User 모델 및 CRUD)
2. **BE 작업**: Feature 2 (회원가입 API), Feature 3 (로그인 API)
3. **FE 작업**: Feature 2 (회원가입 UI), Feature 3 (로그인 UI)
4. **통합**: Feature 4 (인증 미들웨어 및 상태 관리)

---

## 참고사항

- 비밀번호는 반드시 해싱하여 저장 (bcrypt 권장)
- JWT 토큰의 SECRET_KEY는 환경변수로 관리
- CORS 설정 확인 (프론트엔드-백엔드 통신)
- API 응답은 일관된 형식 유지 (success/error 구조)
