// 로그인 시작: 백엔드에서 DataGSM 로그인 주소 + code_verifier를 받아
// code_verifier는 httpOnly 쿠키에 숨기고 브라우저를 DataGSM 로그인 화면으로 보냄
import { NextRequest, NextResponse } from 'next/server';
import { backendBase, cookieOptions, NEXT_COOKIE, VERIFIER_COOKIE } from '@/lib/server/session';

export async function GET(request: NextRequest) {
  const loginPage = new URL('/login', request.url);
  try {
    const res = await fetch(`${backendBase(request)}/auth/oauth/url`, { cache: 'no-store' });
    const json = await res.json();
    if (!json?.success) throw new Error('oauth url');
    const { url, code_verifier } = json.data as { url: string; code_verifier: string };

    const redirect = NextResponse.redirect(url);
    redirect.cookies.set(VERIFIER_COOKIE, code_verifier, cookieOptions(10 * 60));
    // 로그인 후 돌아갈 화면 (같은 사이트 경로만 허용)
    const next = request.nextUrl.searchParams.get('next');
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      redirect.cookies.set(NEXT_COOKIE, next, cookieOptions(10 * 60));
    }
    return redirect;
  } catch {
    loginPage.searchParams.set('error', 'unavailable');
    return NextResponse.redirect(loginPage);
  }
}
