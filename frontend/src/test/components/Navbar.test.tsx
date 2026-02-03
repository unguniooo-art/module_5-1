/**
 * Navbar 컴포넌트 테스트
 *
 * 테스트 대상:
 * - 컴포넌트 렌더링
 * - 토큰 없을 때 로그인/회원가입 버튼 표시
 * - 토큰 있을 때 사용자명과 로그아웃 버튼 표시
 * - /api/auth/me API 호출 확인
 * - 로그아웃 클릭 시 토큰 삭제 및 페이지 이동
 * - 버튼 클릭 시 페이지 이동
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Navbar from '@/components/Navbar';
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

const mockIsAuthenticated = authModule.isAuthenticated as jest.Mock;
const mockFetchWithAuth = authModule.fetchWithAuth as jest.Mock;
const mockRemoveToken = authModule.removeToken as jest.Mock;

describe('Navbar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('컴포넌트 렌더링', () => {
    it('Navbar가 올바르게 렌더링된다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByText('Module 5 App')).toBeInTheDocument();
      });
    });

    it('홈 링크가 올바른 경로로 설정되어 있다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        const homeLink = screen.getByRole('link', { name: 'Module 5 App' });
        expect(homeLink).toHaveAttribute('href', '/');
      });
    });
  });

  describe('토큰 없을 때 로그인/회원가입 버튼 표시', () => {
    it('로그인하지 않은 상태에서 로그인 버튼이 표시된다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument();
      });
    });

    it('로그인하지 않은 상태에서 회원가입 버튼이 표시된다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: '회원가입' })).toBeInTheDocument();
      });
    });

    it('로그인 링크가 올바른 경로로 설정되어 있다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
      });
    });

    it('회원가입 링크가 올바른 경로로 설정되어 있다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: '회원가입' })).toHaveAttribute('href', '/register');
      });
    });
  });

  describe('토큰 있을 때 사용자명과 로그아웃 버튼 표시', () => {
    it('로그인한 상태에서 사용자 이름이 표시된다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByText('testuser')).toBeInTheDocument();
        expect(screen.getByText(/환영합니다,/)).toBeInTheDocument();
      });
    });

    it('로그인한 상태에서 로그아웃 버튼이 표시된다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '로그아웃' })).toBeInTheDocument();
      });
    });

    it('로그인한 상태에서 로그인/회원가입 버튼이 숨겨진다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByText('testuser')).toBeInTheDocument();
      });

      expect(screen.queryByRole('link', { name: '로그인' })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: '회원가입' })).not.toBeInTheDocument();
    });
  });

  describe('/api/auth/me API 호출 확인', () => {
    it('토큰이 있으면 /api/auth/me API를 호출한다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(mockFetchWithAuth).toHaveBeenCalledWith('/api/auth/me');
      });
    });

    it('토큰이 없으면 /api/auth/me API를 호출하지 않는다', async () => {
      mockIsAuthenticated.mockReturnValue(false);
      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument();
      });

      expect(mockFetchWithAuth).not.toHaveBeenCalled();
    });

    it('API 응답이 실패하면 토큰을 삭제한다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(mockRemoveToken).toHaveBeenCalled();
      });
    });

    it('API 호출 중 에러 발생 시 토큰을 삭제한다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockRejectedValueOnce(new Error('Network Error'));

      render(<Navbar />);

      await waitFor(() => {
        expect(mockRemoveToken).toHaveBeenCalled();
      });
    });
  });

  describe('로그아웃 클릭 시 토큰 삭제 및 페이지 이동', () => {
    it('로그아웃 버튼 클릭 시 토큰이 삭제된다', async () => {
      const user = userEvent.setup({ delay: null });
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '로그아웃' })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: '로그아웃' }));

      expect(mockRemoveToken).toHaveBeenCalled();
    });

    it('로그아웃 버튼 클릭 시 홈페이지로 이동한다', async () => {
      const user = userEvent.setup({ delay: null });
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: '로그아웃' })).toBeInTheDocument();
      });

      await user.click(screen.getByRole('button', { name: '로그아웃' }));

      expect(mockPush).toHaveBeenCalledWith('/');
    });
  });

  describe('로딩 상태', () => {
    it('로딩 중에는 로딩 표시가 나타난다', () => {
      mockIsAuthenticated.mockReturnValue(true);
      // 응답을 지연시킴
      mockFetchWithAuth.mockImplementation(
        () => new Promise((resolve) => setTimeout(resolve, 1000))
      );

      render(<Navbar />);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('로딩 완료 후 로딩 표시가 사라진다', async () => {
      mockIsAuthenticated.mockReturnValue(true);
      mockFetchWithAuth.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 1, username: 'testuser', email: 'test@example.com' }),
      });

      render(<Navbar />);

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument();
      });
    });
  });
});
