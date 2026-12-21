// 로그아웃: 백엔드에 알리고(실패해도 무시) 로그인 쿠키를 모두 지움
import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_COOKIE, backendBase, clearSessionCookies } from '@/lib/server/session';

export async function POST(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  if (access) {
    await fetch(`${backendBase(request)}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}` },
      cache: 'no-store',
    }).catch(() => {});
  }
  const res = NextResponse.json({ success: true, data: {} });
  clearSessionCookies(res);
  return res;
}
