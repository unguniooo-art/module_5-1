/**
 * LoginPage 컴포넌트 테스트
 *
 * 테스트 대상:
 * - 페이지 렌더링
 * - 입력 필드 표시 및 상태 업데이트
 * - 로그인 성공 시 토큰 저장 및 페이지 이동
 * - 잘못된 자격증명 에러 처리
 * - API 에러 처리
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '@/app/login/page';
import * as authModule from '@/lib/auth';

// next/navigation mock
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

// auth 모듈 mock
jest.mock('@/lib/auth', () => ({
  setToken: jest.fn(),
  getToken: jest.fn(),
  removeToken: jest.fn(),
  isAuthenticated: jest.fn(),
  fetchWithAuth: jest.fn(),
}));

// fetch mock
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('LoginPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('페이지 렌더링', () => {
    it('로그인 페이지가 올바르게 렌더링된다', () => {
      render(<LoginPage />);

      expect(screen.getByRole('heading', { name: '로그인' })).toBeInTheDocument();
      expect(screen.getByText('계정에 로그인하세요')).toBeInTheDocument();
    });

    it('모든 입력 필드가 표시된다', () => {
      render(<LoginPage />);

      expect(screen.getByLabelText('사용자 이름 또는 이메일')).toBeInTheDocument();
      expect(screen.getByLabelText('비밀번호')).toBeInTheDocument();
    });

    it('로그인 버튼이 표시된다', () => {
      render(<LoginPage />);

      expect(screen.getByRole('button', { name: '로그인' })).toBeInTheDocument();
    });

    it('회원가입 링크가 표시된다', () => {
      render(<LoginPage />);

      expect(screen.getByText('아직 계정이 없으신가요?')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '회원가입' })).toHaveAttribute('href', '/register');
    });
  });

  describe('필드 입력 시 상태 업데이트', () => {
    it('사용자 이름/이메일 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LoginPage />);

      const usernameInput = screen.getByLabelText('사용자 이름 또는 이메일');
      await user.type(usernameInput, 'testuser');

      expect(usernameInput).toHaveValue('testuser');
    });

    it('비밀번호 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LoginPage />);

      const passwordInput = screen.getByLabelText('비밀번호');
      await user.type(passwordInput, 'password123');

      expect(passwordInput).toHaveValue('password123');
    });
  });

  describe('유효성 검사', () => {
    it('사용자 이름/이메일 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LoginPage />);

      await user.click(screen.getByRole('button', { name: '로그인' }));

      expect(screen.getByText('사용자 이름 또는 이메일을 입력해주세요.')).toBeInTheDocument();
    });

    it('비밀번호 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      expect(screen.getByText('비밀번호를 입력해주세요.')).toBeInTheDocument();
    });
  });

  describe('로그인 성공 시 토큰 저장 및 페이지 이동', () => {
    it('로그인 성공 시 토큰이 저장되고 홈페이지로 이동한다', async () => {
      const user = userEvent.setup({ delay: null });
      const mockToken = 'jwt-token-12345';
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: mockToken, token_type: 'bearer' }),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(authModule.setToken).toHaveBeenCalledWith(mockToken);
        expect(mockPush).toHaveBeenCalledWith('/');
      });
    });

    it('API 요청 시 올바른 데이터가 전송된다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ access_token: 'token', token_type: 'bearer' }),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'mypassword');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username_or_email: 'test@example.com',
          password: 'mypassword',
        }),
      });
    });
  });

  describe('잘못된 자격증명 에러 처리', () => {
    it('401 응답 시 자격증명 에러 메시지를 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Invalid credentials' }),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'wronguser');
      await user.type(screen.getByLabelText('비밀번호'), 'wrongpass');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(screen.getByText('사용자 이름/이메일 또는 비밀번호가 올바르지 않습니다.')).toBeInTheDocument();
      });
    });
  });

  describe('API 에러 처리', () => {
    it('서버에서 문자열 에러 메시지를 반환하면 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ detail: '계정이 비활성화되었습니다.' }),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(screen.getByText('계정이 비활성화되었습니다.')).toBeInTheDocument();
      });
    });

    it('서버에서 유효성 검사 에러 배열을 반환하면 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: async () => ({
          detail: [
            { loc: ['body', 'password'], msg: '비밀번호 형식이 올바르지 않습니다.' },
          ],
        }),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'pass');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(screen.getByText('비밀번호 형식이 올바르지 않습니다.')).toBeInTheDocument();
      });
    });

    it('서버 응답에 detail이 없으면 기본 에러 메시지를 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({}),
      });

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(screen.getByText('로그인에 실패했습니다. 다시 시도해주세요.')).toBeInTheDocument();
      });
    });

    it('네트워크 에러 발생 시 에러 메시지를 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockRejectedValueOnce(new Error('Network Error'));

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      await waitFor(() => {
        expect(screen.getByText('서버와의 연결에 실패했습니다. 다시 시도해주세요.')).toBeInTheDocument();
      });
    });
  });

  describe('로딩 상태', () => {
    it('폼 제출 중에는 버튼이 비활성화되고 로딩 텍스트가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      // 응답을 지연시킴
      mockFetch.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(() => {
              resolve({
                ok: true,
                json: async () => ({ access_token: 'token', token_type: 'bearer' }),
              });
            }, 1000)
          )
      );

      render(<LoginPage />);

      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 'testuser');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '로그인' }));

      expect(screen.getByText('로그인 중...')).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });

  describe('입력 시 에러 클리어', () => {
    it('에러 표시 후 입력하면 해당 필드의 에러가 사라진다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<LoginPage />);

      // 빈 폼 제출하여 에러 발생
      await user.click(screen.getByRole('button', { name: '로그인' }));
      expect(screen.getByText('사용자 이름 또는 이메일을 입력해주세요.')).toBeInTheDocument();

      // 입력 시 에러 클리어
      await user.type(screen.getByLabelText('사용자 이름 또는 이메일'), 't');
      expect(screen.queryByText('사용자 이름 또는 이메일을 입력해주세요.')).not.toBeInTheDocument();
    });
  });
});
