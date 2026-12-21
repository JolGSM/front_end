// 인증 — DataGSM OAuth 2.0 + PKCE
// 토큰은 Next 서버가 httpOnly 쿠키로 관리하므로(브라우저 JS는 토큰을 볼 수 없음) 여기서는 Next의 /api/auth/* 만 부름
//   /api/auth/login    → 백엔드 /auth/oauth/url, code_verifier를 쿠키에 숨기고 DataGSM으로 이동
//   /api/auth/callback → 백엔드 /auth/oauth/callback, 토큰을 쿠키로 저장
//   /api/auth/logout   → 백엔드 /auth/logout, 쿠키 삭제

import { ApiError, ApiResponse, NETWORK_ERROR } from '@/types/api';

// 1단계: DataGSM 로그인 화면으로 이동 (next: 로그인 후 돌아올 화면)
export function startOAuthLogin(next?: string | null): void {
  const qs = next ? `?next=${encodeURIComponent(next)}` : '';
  window.location.href = `/api/auth/login${qs}`;
}

// 2단계: DataGSM이 돌려준 code로 로그인 완료 → 돌아갈 화면 경로를 반환
export async function completeOAuthLogin(code: string): Promise<string> {
  let json: ApiResponse<{ next: string }>;
  try {
    const res = await fetch('/api/auth/callback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    json = await res.json();
  } catch {
    throw new ApiError(NETWORK_ERROR, '서버에 연결할 수 없습니다', 0);
  }
  if (!json.success) throw new ApiError(json.error.code, json.error.message);
  return json.data.next;
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
}

// 실시간 연결(WebSocket, 졸음 감지 헬퍼)용 액세스 토큰 — 로그인 안 돼 있으면 null
export async function getRealtimeToken(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/ws-token', { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as ApiResponse<{ token: string }>;
    return json.success ? json.data.token : null;
  } catch {
    return null;
  }
}
