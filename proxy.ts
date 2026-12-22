// 화면 접근 제어 (Next 16 proxy, 옛 middleware) — 페이지를 그리기 전에 서버에서 로그인 여부를 확인
// - 로그인 쿠키가 없으면 로그인 화면으로 (원래 가려던 주소는 ?next= 로 넘겨서 로그인 후 돌아옴)
// - 로그인한 상태로 로그인 화면에 오면 대시보드로
// 쿠키가 있어도 실제로 만료됐을 수 있는데, 그때는 API 호출이 401 → 프론트가 로그인 화면으로 보냄
import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/signup', '/callback', '/auth/callback'];

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has('jolgsm_rt') || request.cookies.has('jolgsm_at');
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (pathname === '/') {
    return NextResponse.redirect(new URL(hasSession ? '/dashboard' : '/login', request.url));
  }
  if (!hasSession && !isPublic) {
    const login = new URL('/login', request.url);
    login.searchParams.set('next', `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  if (hasSession && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }
  return NextResponse.next();
}

export const config = {
  // API·정적 파일·아이콘은 검사하지 않음
  matcher: ['/((?!api|_next/static|_next/image|icon|apple-icon|favicon.ico|.*\.(?:png|jpg|jpeg|svg|ico|webp|zip)$).*)'],
};
