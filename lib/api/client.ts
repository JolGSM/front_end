// 모든 API 요청이 공통으로 거쳐가는 함수 — 백엔드: github.com/JolGSM/back_end (FastAPI gateway :8000)
// baseURL 붙이기, 토큰 자동 첨부, {success, data} 파싱, 토큰 만료(401) 시 재발급 1회 재시도를 여기 한 곳에서만 처리

import { ApiError, ApiResponse, INVALID_RESPONSE, NETWORK_ERROR } from '@/types/api';
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from '@/lib/auth/token-storage';

// 기본값 /backend: next.config.ts의 rewrites가 BACKEND_URL(gateway)로 전달 — gateway에 CORS가 없어서 같은 출처로 우회
// gateway 경로는 prefix 없이 /auth, /calendar, /sessions ... 그대로임 (back_end/gateway/app/main.py ROUTE_MAP)
// NEXT_PUBLIC_API_URL을 지정하면 그 주소로 직접 호출 (백엔드에 CORS가 설정된 배포 환경용)
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || '/backend').replace(/\/$/, '');

async function rawRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = getAccessToken();

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(options?.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options?.headers,
      },
    });
  } catch {
    throw new ApiError(NETWORK_ERROR, '서버에 연결할 수 없습니다', 0);
  }

  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new ApiError(INVALID_RESPONSE, `서버 응답을 해석할 수 없습니다 (HTTP ${res.status})`, res.status);
  }

  if (!json || typeof json !== 'object' || !('success' in json)) {
    // FastAPI 기본 에러 형식 { detail } — room/user 서비스의 401(HTTPException), 토큰 누락(HTTPBearer), 422 검증 오류
    const detail = (json as { detail?: unknown } | null)?.detail;
    if (detail !== undefined) {
      const message = typeof detail === 'string' ? detail : '요청 값이 올바르지 않습니다';
      throw new ApiError(res.status === 422 ? 'VALIDATION_ERROR' : `HTTP_${res.status}`, message, res.status);
    }
    throw new ApiError(INVALID_RESPONSE, `공통 응답 형식이 아닙니다 (HTTP ${res.status})`, res.status);
  }

  if (!json.success) {
    throw new ApiError(json.error?.code ?? 'UNKNOWN', json.error?.message ?? '알 수 없는 오류', res.status);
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

const NO_REFRESH_ENDPOINTS = ['/auth/refresh', '/auth/oauth/url', '/auth/oauth/callback'];

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const tokenUsed = getAccessToken();
  try {
    return await rawRequest<T>(endpoint, options);
  } catch (err) {
    // 401(토큰 없음/만료)만 재발급 대상 — 인증 관련 엔드포인트 자체의 실패는 재시도하지 않음(무한루프 방지)
    if (err instanceof ApiError && err.status === 401 && !NO_REFRESH_ENDPOINTS.includes(endpoint)) {
      // 이 요청이 나간 뒤 다른 요청이 이미 재발급을 끝냈으면 새 토큰으로 바로 재시도 (재발급 중복 방지)
      const current = getAccessToken();
      if (current && current !== tokenUsed) return rawRequest<T>(endpoint, options);
      const refreshed = await tryRefreshToken();
      if (refreshed) return rawRequest<T>(endpoint, options);
    }
    throw err;
  }
}

// 쿼리스트링 생성 — undefined 값은 빼고 붙임
export function withQuery(endpoint: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}
