# 인증 시스템 테스트 체크리스트

이 문서는 로그인 및 인증 시스템의 테스트 항목을 정리한 체크리스트입니다.

## 데이터베이스 (DB) 테스트

### User 모델 테스트
- [ ] User 테이블이 정상적으로 생성되는지 확인
- [ ] 모든 필드(id, username, email, hashed_password, created_at, updated_at)가 올바르게 정의되었는지 확인
- [ ] username과 email의 unique 제약조건이 동작하는지 확인
- [ ] created_at이 자동으로 설정되는지 확인
- [ ] updated_at이 수정 시 자동으로 업데이트되는지 확인

### User CRUD 테스트
- [ ] `create_user()`: 사용자가 정상적으로 생성되는지 확인
- [ ] `create_user()`: 중복 username으로 생성 시 에러 발생 확인
- [ ] `create_user()`: 중복 email로 생성 시 에러 발생 확인
- [ ] `get_user_by_id()`: ID로 사용자 조회가 정상 동작하는지 확인
- [ ] `get_user_by_id()`: 존재하지 않는 ID 조회 시 None 반환 확인
- [ ] `get_user_by_username()`: username으로 사용자 조회가 정상 동작하는지 확인
- [ ] `get_user_by_username()`: 존재하지 않는 username 조회 시 None 반환 확인
- [ ] `get_user_by_email()`: email로 사용자 조회가 정상 동작하는지 확인
- [ ] `get_user_by_email()`: 존재하지 않는 email 조회 시 None 반환 확인

---

## 백엔드 (BE) 테스트

### 비밀번호 해싱 유틸리티 테스트
- [ ] `hash_password()`: 비밀번호가 정상적으로 해싱되는지 확인
- [ ] `hash_password()`: 같은 비밀번호를 해싱해도 매번 다른 결과가 나오는지 확인 (salt)
- [ ] `verify_password()`: 올바른 비밀번호 검증 시 True 반환 확인
- [ ] `verify_password()`: 잘못된 비밀번호 검증 시 False 반환 확인

### JWT 토큰 유틸리티 테스트
- [ ] `create_access_token()`: JWT 토큰이 정상적으로 생성되는지 확인
- [ ] `create_access_token()`: 토큰에 페이로드 데이터가 포함되는지 확인
- [ ] `create_access_token()`: 만료 시간이 정상적으로 설정되는지 확인
- [ ] `verify_token()`: 유효한 토큰 검증 시 페이로드 반환 확인
- [ ] `verify_token()`: 유효하지 않은 토큰 검증 시 None 반환 확인
- [ ] `verify_token()`: 만료된 토큰 검증 시 None 반환 확인

### 회원가입 API 테스트 (POST /api/auth/register)
- [ ] 정상적인 회원가입 요청 시 201 상태코드 반환 확인
- [ ] 회원가입 성공 시 UserResponse 스키마 형식으로 응답 반환 확인
- [ ] 비밀번호가 해싱되어 저장되는지 확인
- [ ] 중복 username으로 가입 시 400 에러 반환 확인
- [ ] 중복 email로 가입 시 400 에러 반환 확인
- [ ] 필수 필드 누락 시 422 에러 반환 확인
- [ ] 잘못된 이메일 형식 입력 시 422 에러 반환 확인

### 로그인 API 테스트 (POST /api/auth/login)
- [ ] username으로 로그인 시 정상 동작 확인
- [ ] email로 로그인 시 정상 동작 확인
- [ ] 로그인 성공 시 TokenResponse 스키마 형식으로 응답 반환 확인
- [ ] 로그인 성공 시 access_token과 token_type 포함 확인
- [ ] 존재하지 않는 사용자로 로그인 시 401 에러 반환 확인
- [ ] 잘못된 비밀번호로 로그인 시 401 에러 반환 확인
- [ ] 필수 필드 누락 시 422 에러 반환 확인

### 인증 미들웨어 테스트 (GET /api/auth/me)
- [ ] 유효한 토큰으로 요청 시 현재 사용자 정보 반환 확인
- [ ] 토큰 없이 요청 시 401 에러 반환 확인
- [ ] 잘못된 토큰으로 요청 시 401 에러 반환 확인
- [ ] 만료된 토큰으로 요청 시 401 에러 반환 확인
- [ ] 삭제된 사용자의 토큰으로 요청 시 401 에러 반환 확인

---

## 프론트엔드 (FE) 테스트

### auth.ts 유틸리티 테스트
- [ ] `getToken()`: localStorage에서 토큰을 정상적으로 가져오는지 확인
- [ ] `setToken()`: localStorage에 토큰을 정상적으로 저장하는지 확인
- [ ] `removeToken()`: localStorage에서 토큰을 정상적으로 삭제하는지 확인
- [ ] `isAuthenticated()`: 토큰이 있을 때 true 반환 확인
- [ ] `isAuthenticated()`: 토큰이 없을 때 false 반환 확인
- [ ] `fetchWithAuth()`: Authorization 헤더가 자동으로 추가되는지 확인

### 회원가입 페이지 테스트 (register/page.tsx)
- [ ] 페이지가 정상적으로 렌더링되는지 확인
- [ ] 모든 입력 필드(username, email, password, confirmPassword)가 표시되는지 확인
- [ ] username 필드 입력 시 상태가 업데이트되는지 확인
- [ ] email 필드 입력 시 상태가 업데이트되는지 확인
- [ ] password 필드 입력 시 상태가 업데이트되는지 확인
- [ ] confirmPassword 필드 입력 시 상태가 업데이트되는지 확인
- [ ] 필수 필드 미입력 시 에러 메시지 표시 확인
- [ ] 이메일 형식이 잘못된 경우 에러 메시지 표시 확인
- [ ] 비밀번호가 6자 미만인 경우 에러 메시지 표시 확인
- [ ] 비밀번호 불일치 시 에러 메시지 표시 확인
- [ ] 회원가입 성공 시 로그인 페이지로 이동하는지 확인
- [ ] API 에러 발생 시 에러 메시지가 표시되는지 확인
- [ ] 로그인 페이지 링크가 정상 동작하는지 확인

### 로그인 페이지 테스트 (login/page.tsx)
- [ ] 페이지가 정상적으로 렌더링되는지 확인
- [ ] 모든 입력 필드(username_or_email, password)가 표시되는지 확인
- [ ] username_or_email 필드 입력 시 상태가 업데이트되는지 확인
- [ ] password 필드 입력 시 상태가 업데이트되는지 확인
- [ ] 로그인 성공 시 토큰이 localStorage에 저장되는지 확인
- [ ] 로그인 성공 시 홈 페이지로 이동하는지 확인
- [ ] 잘못된 자격증명 입력 시 에러 메시지 표시 확인
- [ ] API 에러 발생 시 에러 메시지가 표시되는지 확인
- [ ] 회원가입 페이지 링크가 정상 동작하는지 확인

### Navbar 컴포넌트 테스트 (components/Navbar.tsx)
- [ ] 컴포넌트가 정상적으로 렌더링되는지 확인
- [ ] 토큰이 없을 때 "로그인/회원가입" 버튼이 표시되는지 확인
- [ ] 토큰이 있을 때 사용자명과 로그아웃 버튼이 표시되는지 확인
- [ ] /api/auth/me API 호출이 정상적으로 이루어지는지 확인
- [ ] 로그아웃 버튼 클릭 시 토큰이 삭제되는지 확인
- [ ] 로그아웃 버튼 클릭 시 홈 페이지로 이동하는지 확인
- [ ] 로그인 버튼 클릭 시 로그인 페이지로 이동하는지 확인
- [ ] 회원가입 버튼 클릭 시 회원가입 페이지로 이동하는지 확인

---

## End-to-End (E2E) 테스트

### 전체 플로우 테스트
- [ ] 회원가입 → 로그인 → 인증된 페이지 접근 플로우가 정상 동작하는지 확인
- [ ] 로그인 → 새로고침 → 로그인 상태 유지 확인
- [ ] 로그인 → 로그아웃 → 미인증 상태로 전환 확인
- [ ] 보호된 API 엔드포인트에 인증 없이 접근 시 401 에러 확인

---

## 테스트 실행 방법

### 백엔드 테스트
```bash
cd backend
pytest test/
pytest db/test/
```

### 프론트엔드 테스트
```bash
cd frontend
npm test
# 또는
npm run test:watch
```

## 테스트 커버리지 목표
- **백엔드**: 최소 80% 코드 커버리지
- **프론트엔드**: 최소 70% 코드 커버리지
- **데이터베이스**: 모든 CRUD 함수 100% 커버리지
