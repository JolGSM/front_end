// DataGSM이 돌려준 code를 백엔드에서 토큰으로 바꾸고, 토큰은 httpOnly 쿠키로만 저장 (응답 본문엔 토큰을 넣지 않음)
import { NextRequest, NextResponse } from 'next/server';
import {
  backendBase,
  cookieOptions,
  NEXT_COOKIE,
  setSessionCookies,
  TokenPair,
  VERIFIER_COOKIE,
} from '@/lib/server/session';

export async function POST(request: NextRequest) {
  const { code } = (await request.json().catch(() => ({}))) as { code?: string };
  const codeVerifier = request.cookies.get(VERIFIER_COOKIE)?.value;
  if (!code || !codeVerifier) {
    return NextResponse.json(
      { success: false, error: { code: 'AUTH_STATE_MISSING', message: '로그인을 처음부터 다시 시도해주세요.' } },
      { status: 400 }
    );
  }

  let json;
  try {
    const res = await fetch(`${backendBase(request)}/auth/oauth/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, code_verifier: codeVerifier }),
      cache: 'no-store',
    });
    json = await res.json();
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'NETWORK_ERROR', message: '서버에 연결할 수 없습니다.' } },
      { status: 502 }
    );
  }
  if (!json?.success) {
    return NextResponse.json(json ?? { success: false, error: { code: 'AUTH_OAUTH_FAILED', message: '로그인 실패' } }, {
      status: 401,
    });
  }

  const next = request.cookies.get(NEXT_COOKIE)?.value ?? '/dashboard';
  const response = NextResponse.json({ success: true, data: { next } });
  setSessionCookies(response, json.data as TokenPair);
  response.cookies.set(VERIFIER_COOKIE, '', cookieOptions(0));
  response.cookies.set(NEXT_COOKIE, '', cookieOptions(0));
  return response;
}
