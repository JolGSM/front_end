// 서버(Next Route Handler) 전용 — 로그인 토큰을 httpOnly 쿠키로 관리
// 브라우저 JS는 토큰을 읽을 수 없어서(XSS로 탈취 불가) 모든 API 호출은 /api/proxy/* (Next 서버)를 거침
// - jolgsm_at: 액세스 토큰 / jolgsm_rt: 리프레시 토큰 / jolgsm_cv: 로그인 중 잠깐 쓰는 PKCE code_verifier
// - 쿠키라서 같은 브라우저의 새 탭·새 창에서도 로그인이 유지됨

import { NextRequest, NextResponse } from 'next/server';

export const ACCESS_COOKIE = 'jolgsm_at';
export const REFRESH_COOKIE = 'jolgsm_rt';
export const VERIFIER_COOKIE = 'jolgsm_cv';
export const NEXT_COOKIE = 'jolgsm_next';

const FALLBACK_ACCESS_SECONDS = 30 * 60;
const FALLBACK_REFRESH_SECONDS = 7 * 24 * 60 * 60;

// 백엔드 gateway 주소
// - BACKEND_URL이 있으면 그 주소 (내 PC: http://localhost:8000, 배포 컨테이너: http://gateway:8000 권장)
// - 없으면 같은 사이트의 /backend (배포 서버의 Caddy가 gateway로 넘김). 배포 서버는 앞단에서 HTTPS를 처리하므로
//   localhost가 아니면 https로 부름 (http로 부르면 https로 리다이렉트되면서 POST가 깨질 수 있음)
export function backendBase(request: NextRequest): string {
  const fromEnv = process.env.BACKEND_URL?.replace(/\/$/, '');
  if (fromEnv) return fromEnv;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host;
  const isLocal = /^(localhost|127\.|\[::1\])/.test(host);
  return `${isLocal ? 'http' : 'https'}://${host}/backend`;
}

// JWT의 exp(만료 시각)까지 남은 초 — 쿠키 수명을 토큰 수명과 맞춤
function secondsUntilExpiry(token: string, fallback: number): number {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    if (typeof payload.exp === 'number') return Math.max(0, payload.exp - Math.floor(Date.now() / 1000));
  } catch {}
  return fallback;
}

export function isTokenExpired(token: string, skewSeconds = 30): boolean {
  return secondsUntilExpiry(token, Number.MAX_SAFE_INTEGER) <= skewSeconds;
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge,
});

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export function setSessionCookies(res: NextResponse, tokens: TokenPair): void {
  res.cookies.set(ACCESS_COOKIE, tokens.access_token, cookieOptions(secondsUntilExpiry(tokens.access_token, FALLBACK_ACCESS_SECONDS)));
  res.cookies.set(REFRESH_COOKIE, tokens.refresh_token, cookieOptions(secondsUntilExpiry(tokens.refresh_token, FALLBACK_REFRESH_SECONDS)));
}

export function clearSessionCookies(res: NextResponse): void {
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE, VERIFIER_COOKIE, NEXT_COOKIE]) {
    res.cookies.set(name, '', cookieOptions(0));
  }
}

// 리프레시 토큰으로 새 토큰 발급 (POST /auth/refresh) — 실패하면 null
export async function refreshTokens(request: NextRequest, refreshToken: string): Promise<TokenPair | null> {
  try {
    const res = await fetch(`${backendBase(request)}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: 'no-store',
    });
    const json = await res.json();
    return json?.success ? (json.data as TokenPair) : null;
  } catch {
    return null;
  }
}

// 지금 쓸 수 있는 액세스 토큰 — 없거나 곧 만료되면 리프레시 (새로 받은 토큰은 refreshed에 담아 쿠키로 다시 내려줌)
export async function getUsableAccessToken(
  request: NextRequest
): Promise<{ accessToken: string | null; refreshed: TokenPair | null }> {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access && !isTokenExpired(access)) return { accessToken: access, refreshed: null };
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refresh) return { accessToken: null, refreshed: null };
  const refreshed = await refreshTokens(request, refresh);
  return { accessToken: refreshed?.access_token ?? null, refreshed };
}

export function unauthorized(): NextResponse {
  const res = NextResponse.json(
    { success: false, error: { code: 'AUTH_REQUIRED', message: '로그인이 필요합니다.' } },
    { status: 401 }
  );
  clearSessionCookies(res);
  return res;
}
