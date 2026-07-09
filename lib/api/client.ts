// 모든 API 요청이 공통으로 거쳐가는 함수
// baseURL 붙이기, 토큰 자동 첨부, {success, data} 파싱, 토큰 만료 시 재발급 1회 재시도를 여기 한 곳에서만 처리

import { ApiError, ApiResponse } from '@/types/api';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/lib/auth/token-storage';

// 문서 1절: 프론트는 gateway 하나만 바라봄 (예: http://localhost:8000, 배포 시 nginx가 /api/ 뒤를 gateway로 프록시)
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? '';

async function rawRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken();

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  const json: ApiResponse<T> = await res.json();

  if (!json.success) {
    throw new ApiError(json.error.code, json.error.message);
  }

  return json.data;
}

interface RefreshResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

// 동시에 여러 요청이 401을 맞아도 재발급은 한 번만 나가도록 진행 중인 재발급 Promise를 공유
let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  if (!refreshPromise) {
    refreshPromise = rawRequest<RefreshResponse>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then((tokens) => {
        setTokens(tokens.access_token, tokens.refresh_token);
        return true;
      })
      .catch(() => {
        clearTokens();
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    return await rawRequest<T>(endpoint, options);
  } catch (err) {
    // AUTH_TOKEN_INVALID(401)만 재발급 대상 — /auth/refresh 자체의 실패는 재시도하지 않음(무한루프 방지)
    if (err instanceof ApiError && err.code === 'AUTH_TOKEN_INVALID' && endpoint !== '/auth/refresh') {
      const refreshed = await tryRefreshToken();
      if (refreshed) return rawRequest<T>(endpoint, options);
    }
    throw err;
  }
}
