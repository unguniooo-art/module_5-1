/**
 * auth.ts 모듈 테스트
 *
 * 테스트 대상:
 * - getToken(): localStorage에서 토큰 조회
 * - setToken(): localStorage에 토큰 저장
 * - removeToken(): localStorage에서 토큰 삭제
 * - isAuthenticated(): 토큰 존재 여부 확인
 * - fetchWithAuth(): Authorization 헤더 자동 추가
 */

import { getToken, setToken, removeToken, isAuthenticated, fetchWithAuth } from '@/lib/auth';

// localStorage mock 참조
const localStorageMock = window.localStorage as jest.Mocked<Storage>;

describe('auth 모듈', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  describe('getToken()', () => {
    it('localStorage에서 access_token을 조회한다', () => {
      const mockToken = 'test-jwt-token';
      localStorageMock.getItem.mockReturnValue(mockToken);

      const result = getToken();

      expect(localStorageMock.getItem).toHaveBeenCalledWith('access_token');
      expect(result).toBe(mockToken);
    });

    it('토큰이 없으면 null을 반환한다', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const result = getToken();

      expect(localStorageMock.getItem).toHaveBeenCalledWith('access_token');
      expect(result).toBeNull();
    });
  });

  describe('setToken()', () => {
    it('localStorage에 access_token을 저장한다', () => {
      const mockToken = 'new-jwt-token';

      setToken(mockToken);

      expect(localStorageMock.setItem).toHaveBeenCalledWith('access_token', mockToken);
    });

    it('빈 문자열도 저장할 수 있다', () => {
      setToken('');

      expect(localStorageMock.setItem).toHaveBeenCalledWith('access_token', '');
    });
  });

  describe('removeToken()', () => {
    it('localStorage에서 access_token을 삭제한다', () => {
      removeToken();

      expect(localStorageMock.removeItem).toHaveBeenCalledWith('access_token');
    });
  });

  describe('isAuthenticated()', () => {
    it('토큰이 있으면 true를 반환한다', () => {
      localStorageMock.getItem.mockReturnValue('valid-token');

      const result = isAuthenticated();

      expect(result).toBe(true);
    });

    it('토큰이 없으면 false를 반환한다', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const result = isAuthenticated();

      expect(result).toBe(false);
    });
  });

  describe('fetchWithAuth()', () => {
    const originalFetch = global.fetch;

    // mock Response 객체 생성 헬퍼
    const createMockResponse = (body: string, status: number) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => JSON.parse(body),
      text: async () => body,
    });

    beforeEach(() => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse('{}', 200));
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('토큰이 있으면 Authorization 헤더를 추가한다', async () => {
      const mockToken = 'bearer-test-token';
      localStorageMock.getItem.mockReturnValue(mockToken);

      await fetchWithAuth('/api/test');

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          headers: expect.any(Headers),
        })
      );

      // fetch 호출 시 전달된 headers 확인
      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const headers = fetchCall[1].headers as Headers;
      expect(headers.get('Authorization')).toBe(`Bearer ${mockToken}`);
    });

    it('토큰이 없으면 Authorization 헤더를 추가하지 않는다', async () => {
      localStorageMock.getItem.mockReturnValue(null);

      await fetchWithAuth('/api/test');

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const headers = fetchCall[1].headers as Headers;
      expect(headers.get('Authorization')).toBeNull();
    });

    it('기존 options를 유지하면서 headers를 추가한다', async () => {
      const mockToken = 'test-token';
      localStorageMock.getItem.mockReturnValue(mockToken);

      await fetchWithAuth('/api/test', {
        method: 'POST',
        body: JSON.stringify({ data: 'test' }),
      });

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/test',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ data: 'test' }),
        })
      );
    });

    it('기존 headers와 병합한다', async () => {
      const mockToken = 'test-token';
      localStorageMock.getItem.mockReturnValue(mockToken);

      await fetchWithAuth('/api/test', {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const fetchCall = (global.fetch as jest.Mock).mock.calls[0];
      const headers = fetchCall[1].headers as Headers;
      expect(headers.get('Authorization')).toBe(`Bearer ${mockToken}`);
      expect(headers.get('Content-Type')).toBe('application/json');
    });

    it('Response 객체를 반환한다', async () => {
      const mockResponse = createMockResponse('{"success": true}', 200);
      (global.fetch as jest.Mock).mockResolvedValue(mockResponse);
      localStorageMock.getItem.mockReturnValue('test-token');

      const result = await fetchWithAuth('/api/test');

      expect(result).toBe(mockResponse);
    });
  });
});
