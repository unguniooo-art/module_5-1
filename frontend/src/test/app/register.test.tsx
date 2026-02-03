/**
 * RegisterPage 컴포넌트 테스트
 *
 * 테스트 대상:
 * - 페이지 렌더링
 * - 입력 필드 표시 및 상태 업데이트
 * - 유효성 검사 (필수 필드, 이메일 형식, 비밀번호 길이, 비밀번호 일치)
 * - 회원가입 성공/실패 처리
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RegisterPage from '@/app/register/page';

// next/navigation mock
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

// fetch mock
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('RegisterPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('페이지 렌더링', () => {
    it('회원가입 페이지가 올바르게 렌더링된다', () => {
      render(<RegisterPage />);

      expect(screen.getByRole('heading', { name: '회원가입' })).toBeInTheDocument();
      expect(screen.getByText('새 계정을 만들어주세요')).toBeInTheDocument();
    });

    it('모든 입력 필드가 표시된다', () => {
      render(<RegisterPage />);

      expect(screen.getByLabelText('사용자 이름')).toBeInTheDocument();
      expect(screen.getByLabelText('이메일')).toBeInTheDocument();
      expect(screen.getByLabelText('비밀번호')).toBeInTheDocument();
      expect(screen.getByLabelText('비밀번호 확인')).toBeInTheDocument();
    });

    it('회원가입 버튼이 표시된다', () => {
      render(<RegisterPage />);

      expect(screen.getByRole('button', { name: '회원가입' })).toBeInTheDocument();
    });

    it('로그인 링크가 표시된다', () => {
      render(<RegisterPage />);

      expect(screen.getByText('이미 계정이 있으신가요?')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
    });
  });

  describe('필드 입력 시 상태 업데이트', () => {
    it('사용자 이름 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      const usernameInput = screen.getByLabelText('사용자 이름');
      await user.type(usernameInput, 'testuser');

      expect(usernameInput).toHaveValue('testuser');
    });

    it('이메일 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      const emailInput = screen.getByLabelText('이메일');
      await user.type(emailInput, 'test@example.com');

      expect(emailInput).toHaveValue('test@example.com');
    });

    it('비밀번호 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      const passwordInput = screen.getByLabelText('비밀번호');
      await user.type(passwordInput, 'password123');

      expect(passwordInput).toHaveValue('password123');
    });

    it('비밀번호 확인 입력 시 값이 업데이트된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      const confirmPasswordInput = screen.getByLabelText('비밀번호 확인');
      await user.type(confirmPasswordInput, 'password123');

      expect(confirmPasswordInput).toHaveValue('password123');
    });
  });

  describe('필수 필드 미입력 시 에러 메시지', () => {
    it('사용자 이름 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      const submitButton = screen.getByRole('button', { name: '회원가입' });
      await user.click(submitButton);

      expect(screen.getByText('사용자 이름을 입력해주세요.')).toBeInTheDocument();
    });

    it('이메일 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('이메일을 입력해주세요.')).toBeInTheDocument();
    });

    it('비밀번호 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('비밀번호를 입력해주세요.')).toBeInTheDocument();
    });

    it('비밀번호 확인 미입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('비밀번호 확인을 입력해주세요.')).toBeInTheDocument();
    });
  });

  describe('이메일 형식 검증', () => {
    it('잘못된 이메일 형식 입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      // 모든 필드를 유효하게 채우되 이메일만 무효하게
      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      const emailInput = screen.getByLabelText('이메일');
      // 이메일 필드를 직접 입력 (@ 없는 형식)
      await user.clear(emailInput);
      await user.type(emailInput, 'invalidemail');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');

      // 폼 제출
      const form = screen.getByRole('button', { name: '회원가입' }).closest('form');
      if (form) {
        fireEvent.submit(form);
      }

      await waitFor(() => {
        expect(screen.getByText('올바른 이메일 형식이 아닙니다.')).toBeInTheDocument();
      });
    });

    it('도메인에 점이 없는 이메일도 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      const emailInput = screen.getByLabelText('이메일');
      await user.clear(emailInput);
      await user.type(emailInput, 'test@domain');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');

      // 폼 제출
      const form = screen.getByRole('button', { name: '회원가입' }).closest('form');
      if (form) {
        fireEvent.submit(form);
      }

      await waitFor(() => {
        expect(screen.getByText('올바른 이메일 형식이 아닙니다.')).toBeInTheDocument();
      });
    });
  });

  describe('비밀번호 길이 검증', () => {
    it('6자 미만 비밀번호 입력 시 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), '12345');
      await user.type(screen.getByLabelText('비밀번호 확인'), '12345');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('비밀번호는 6자 이상이어야 합니다.')).toBeInTheDocument();
    });
  });

  describe('비밀번호 불일치 에러', () => {
    it('비밀번호와 확인이 일치하지 않으면 에러 메시지가 표시된다', async () => {
      const user = userEvent.setup({ delay: null });
      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'differentpass');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('비밀번호가 일치하지 않습니다.')).toBeInTheDocument();
    });
  });

  describe('회원가입 성공 시 페이지 이동', () => {
    it('회원가입 성공 시 성공 메시지가 표시되고 로그인 페이지로 이동한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      await waitFor(() => {
        expect(screen.getByText('회원가입이 완료되었습니다! 로그인 페이지로 이동합니다.')).toBeInTheDocument();
      });

      // setTimeout 실행
      jest.advanceTimersByTime(1500);

      expect(mockPush).toHaveBeenCalledWith('/login');
    });

    it('API 요청 시 올바른 데이터가 전송된다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: 'testuser',
          email: 'test@example.com',
          password: 'password123',
        }),
      });
    });
  });

  describe('API 에러 처리', () => {
    it('서버에서 문자열 에러 메시지를 반환하면 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ detail: '이미 사용 중인 이메일입니다.' }),
      });

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      await waitFor(() => {
        expect(screen.getByText('이미 사용 중인 이메일입니다.')).toBeInTheDocument();
      });
    });

    it('서버에서 유효성 검사 에러 배열을 반환하면 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          detail: [
            { loc: ['body', 'email'], msg: '유효하지 않은 이메일 주소입니다.' },
          ],
        }),
      });

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      await waitFor(() => {
        expect(screen.getByText('유효하지 않은 이메일 주소입니다.')).toBeInTheDocument();
      });
    });

    it('서버 응답에 detail이 없으면 기본 에러 메시지를 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      });

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      await waitFor(() => {
        expect(screen.getByText('회원가입에 실패했습니다. 다시 시도해주세요.')).toBeInTheDocument();
      });
    });

    it('네트워크 에러 발생 시 에러 메시지를 표시한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockFetch.mockRejectedValueOnce(new Error('Network Error'));

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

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
                json: async () => ({}),
              });
            }, 1000)
          )
      );

      render(<RegisterPage />);

      await user.type(screen.getByLabelText('사용자 이름'), 'testuser');
      await user.type(screen.getByLabelText('이메일'), 'test@example.com');
      await user.type(screen.getByLabelText('비밀번호'), 'password123');
      await user.type(screen.getByLabelText('비밀번호 확인'), 'password123');
      await user.click(screen.getByRole('button', { name: '회원가입' }));

      expect(screen.getByText('처리 중...')).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });
});
