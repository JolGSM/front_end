// 모든 API 요청이 공통으로 거쳐가는 함수 — 백엔드: github.com/JolGSM/back_end (FastAPI gateway)
// 브라우저는 백엔드를 직접 부르지 않고 Next 서버의 /api/proxy/* 를 부름
// → Next 서버가 httpOnly 쿠키의 토큰을 붙여 gateway로 전달하고, 토큰이 만료되면 알아서 재발급함 (app/api/proxy)
// 로그인이 풀렸으면(401) 로그인 화면으로 보냄 — 빈 화면·0%가 정상처럼 보이지 않도록

import { ApiError, ApiResponse, INVALID_RESPONSE, NETWORK_ERROR } from '@/types/api';

const BASE_URL = '/api/proxy';

function goToLogin(): void {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/login')) return;
  const next = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`/login?next=${encodeURIComponent(next)}&expired=1`);
}

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        // FormData(파일 업로드)는 브라우저가 boundary가 들어간 multipart 헤더를 직접 붙여야 하므로 건드리지 않음
        ...(options?.body !== undefined && !(options.body instanceof FormData) && { 'Content-Type': 'application/json' }),
        ...options?.headers,
      },
    });
  } catch {
    throw new ApiError(NETWORK_ERROR, '서버에 연결할 수 없습니다', 0);
  }

  if (res.status === 401) {
    goToLogin();
    throw new ApiError('AUTH_REQUIRED', '로그인이 필요합니다', 401);
  }

  // 204 No Content (예: 스터디룸 삭제) — 본문이 없으므로 성공으로 끝냄
  if (res.status === 204) return undefined as T;

  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new ApiError(INVALID_RESPONSE, `서버 응답을 해석할 수 없습니다 (HTTP ${res.status})`, res.status);
  }

  if (!json || typeof json !== 'object' || !('success' in json)) {
    // FastAPI 기본 에러 형식 { detail } — 토큰 누락(HTTPBearer), 422 검증 오류 등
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

// 쿼리스트링 생성 — undefined 값은 빼고 붙임
export function withQuery(endpoint: string, params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${endpoint}?${qs}` : endpoint;
}
