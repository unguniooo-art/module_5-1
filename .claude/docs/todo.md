# TODO List

프로젝트 작업 목록을 feature 단위로 관리합니다.

---

## Feature 1: User 모델 및 데이터베이스 설정

### DB
- [x] User 테이블 모델 생성 (SQLAlchemy)
  - [x] id (Primary Key)
  - [x] username (Unique, Not Null)
  - [x] email (Unique, Not Null)
  - [x] hashed_password (Not Null)
  - [x] created_at (Timestamp)
  - [x] updated_at (Timestamp)
- [x] User CRUD 함수 구현
  - [x] create_user (회원 생성)
  - [x] get_user_by_username (username으로 조회)
  - [x] get_user_by_email (email로 조회)
  - [x] get_user_by_id (id로 조회)

### BE
- [x] 비밀번호 해싱 유틸리티 함수 구현
  - [x] hash_password (bcrypt 사용)
  - [x] verify_password (비밀번호 검증)

### FE
- [ ] (해당 없음)

---

## Feature 2: 회원가입 기능

### DB
- [x] (Feature 1에서 완료)

### BE
- [x] 회원가입 Pydantic 스키마 생성
  - [x] UserCreate (요청 스키마)
  - [x] UserResponse (응답 스키마)
- [x] 회원가입 API 엔드포인트 구현
  - [x] POST /api/auth/register
  - [x] 이메일/username 중복 검사
  - [x] 비밀번호 해싱 처리
  - [x] 유저 생성 및 응답
- [x] 회원가입 API 테스트 작성

### FE
- [x] 회원가입 페이지 생성 (/register)
- [x] 회원가입 폼 컴포넌트 구현
  - [x] username 입력 필드
  - [x] email 입력 필드
  - [x] password 입력 필드
  - [x] password 확인 필드
  - [x] 제출 버튼
- [x] 회원가입 API 호출 로직 구현
- [x] 폼 유효성 검사 (클라이언트 사이드)
- [x] 에러 처리 및 사용자 피드백 UI

---

## Feature 3: 로그인 기능

### DB
- [x] (Feature 1에서 완료)

### BE
- [x] JWT 토큰 생성/검증 유틸리티 구현
  - [x] create_access_token
  - [x] verify_token
- [x] 로그인 Pydantic 스키마 생성
  - [x] LoginRequest (username/email, password)
  - [x] TokenResponse (access_token, token_type)
- [x] 로그인 API 엔드포인트 구현
  - [x] POST /api/auth/login
  - [x] 사용자 인증 (username/email + password 검증)
  - [x] JWT 토큰 발급
- [x] 로그인 API 테스트 작성

### FE
- [x] 로그인 페이지 생성 (/login)
- [x] 로그인 폼 컴포넌트 구현
  - [x] username/email 입력 필드
  - [x] password 입력 필드
  - [x] 로그인 버튼
  - [x] 회원가입 링크
- [x] 로그인 API 호출 로직 구현
- [x] JWT 토큰 저장 (localStorage/cookie)
- [x] 에러 처리 및 사용자 피드백 UI

---

## Feature 4: 인증/인가 (Auth Middleware)

### DB
- [x] (해당 없음)

### BE
- [x] JWT 인증 미들웨어 구현
  - [x] get_current_user (토큰에서 사용자 정보 추출)
  - [x] require_auth (인증 필수 데코레이터)
- [x] 보호된 엔드포인트 예제 구현
  - [x] GET /api/auth/me (현재 로그인한 사용자 정보)
- [x] 로그아웃 처리 (필요시)

### FE
- [x] 인증 상태 관리 구현
  - [x] AuthContext 또는 전역 상태 설정
  - [x] 토큰 자동 갱신 로직 (선택)
- [x] 보호된 페이지 라우팅 처리
  - [x] 미인증 시 로그인 페이지로 리다이렉트
- [x] 로그아웃 기능 구현
  - [x] 로그아웃 버튼
  - [x] 토큰 삭제 및 상태 초기화
- [x] 네비게이션 바에 로그인/로그아웃 버튼 표시

---

## Feature 5: AI 코드 리뷰 (로그인 필수)

### DB
- [ ] (해당 없음 - 이력 저장하지 않음)

### BE
- [ ] 환경 설정
  - [ ] .env에 ANTHROPIC_API_KEY 추가
  - [ ] requirements.txt에 anthropic 패키지 추가
- [ ] Pydantic 스키마 생성 (schemas/code_review.py)
  - [ ] CodeReviewRequest (code, language, review_type)
  - [ ] CodeIssue (severity, category, description, line, suggestion)
  - [ ] RefactoringSuggestion (title, description, code_example)
  - [ ] CodeReviewResponse (summary, issues, refactoring_suggestions, score, language_detected)
- [ ] 프롬프트 템플릿 구현 (utils/prompts.py)
  - [ ] create_code_review_prompt 함수
  - [ ] 시스템 프롬프트 (역할, 평가 기준, JSON 형식 지정)
  - [ ] 사용자 프롬프트 (언어 힌트, 리뷰 타입별 지시)
- [ ] AI Service 구현 (services/ai_service.py)
  - [ ] AIService 클래스
  - [ ] review_code 메서드 (Claude API 호출)
  - [ ] 에러 처리 (API 실패, JSON 파싱 실패, Rate limit)
- [ ] 코드 리뷰 라우터 (routers/code_review.py)
  - [ ] POST /api/code-review (인증 필요, 코드 리뷰 수행)
  - [ ] GET /api/code-review/health (AI 서비스 상태 확인)
- [ ] main.py에 라우터 등록
- [ ] API 테스트 (Swagger UI)

### FE
- [ ] 타입 및 API 함수 (lib/codeReview.ts)
  - [ ] TypeScript 인터페이스 정의
  - [ ] submitCodeReview 함수 (fetchWithAuth 사용)
- [ ] 코드 리뷰 페이지 (app/code-review/page.tsx)
  - [ ] 인증 체크 (useAuth)
  - [ ] 입력 섹션 (언어 선택, 리뷰 타입, 코드 입력, 제출 버튼)
  - [ ] 결과 섹션 (로딩, 점수, 요약, 이슈 목록, 리팩토링 제안)
  - [ ] 상태 관리 (code, language, reviewType, loading, result, error)
  - [ ] 에러 처리 및 로딩 애니메이션
- [ ] 네비게이션에 코드 리뷰 링크 추가
- [ ] 홈 페이지에 코드 리뷰 버튼 추가

---

## 작업 순서 (권장)

1. **DB 작업**: Feature 1 (User 모델 및 CRUD)
2. **BE 작업**: Feature 2 (회원가입 API), Feature 3 (로그인 API)
3. **FE 작업**: Feature 2 (회원가입 UI), Feature 3 (로그인 UI)
4. **통합**: Feature 4 (인증 미들웨어 및 상태 관리)
5. **BE 작업**: Feature 5 - BE (AI API 연동 및 코드 리뷰 API)
6. **FE 작업**: Feature 5 - FE (코드 입력 UI 및 결과 표시)
7. **통합 테스트**: 엔드투엔드 테스트 및 에러 처리 검증

---

## 참고사항

### AI API
- **추천**: Claude API (Anthropic)
  - 모델: claude-3-5-sonnet-20241022
  - 코드 분석에 특화, 긴 컨텍스트 지원 (200K 토큰)
  - 비용 효율적: 입력 $3/1M, 출력 $15/1M
- **대안**: OpenAI GPT-4 Turbo (gpt-4-turbo-preview)

### 보안
- 비밀번호는 반드시 해싱하여 저장 (bcrypt 권장)
- JWT 토큰의 SECRET_KEY는 환경변수로 관리
- API 키는 .env 파일에 저장 (.gitignore에 추가)
- 모든 코드 리뷰 API는 인증 필수 (get_current_user 의존성)
- 사용자 입력 검증 (코드 길이 제한: 50,000자)
- CORS 설정 확인 (프론트엔드-백엔드 통신)
- API 응답은 일관된 형식 유지 (success/error 구조)

### 비용 관리
- 예상 비용: 요청당 약 $0.033 (Claude API 기준)
- 월 1,000 요청: 약 $33
- 코드 길이 제한으로 비용 절감

### 향후 확장
- 리뷰 이력 저장 (DB 모델 추가)
- 코드 스니펫 공유 기능
- 다양한 AI 모델 지원 (GPT-4, Gemini)
- 스트리밍 응답 (실시간 결과 표시)
