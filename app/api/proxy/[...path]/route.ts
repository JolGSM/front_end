// 브라우저 → /api/proxy/<백엔드 경로> → (토큰 쿠키를 Authorization 헤더로 바꿔) 백엔드 gateway
// - 액세스 토큰이 만료됐으면 리프레시 토큰으로 새로 받아 한 번 더 시도하고 새 쿠키를 내려줌
// - 리프레시도 실패하면 401 + 쿠키 삭제 → 프론트가 로그인 화면으로 이동
import { NextRequest, NextResponse } from 'next/server';
import {
  backendBase,
  getUsableAccessToken,
  REFRESH_COOKIE,
  refreshTokens,
  setSessionCookies,
  TokenPair,
  unauthorized,
} from '@/lib/server/session';

async function forward(request: NextRequest, path: string[], body: ArrayBuffer | undefined, token: string | null) {
  // 경로 조각은 하나씩 인코딩 — '..' 같은 조각으로 다른 서버 경로를 만들 수 없게 함
  if (path.some((seg) => seg === '..' || seg === '.')) return null;
  const target = `${backendBase(request)}/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const headers: Record<string, string> = {};
  const contentType = request.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(target, { method: request.method, headers, body, cache: 'no-store', redirect: 'manual' });
}

async function handle(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();

  let { accessToken, refreshed } = await getUsableAccessToken(request);
  if (!accessToken && !request.cookies.get(REFRESH_COOKIE)) return unauthorized();

  let upstream: Response | null;
  try {
    upstream = await forward(request, path, body, accessToken);
    // 쿠키의 액세스 토큰이 서버에서 거절되면(만료·폐기) 리프레시 후 한 번 더
    if (upstream?.status === 401 && !refreshed) {
      const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
      refreshed = refresh ? await refreshTokens(request, refresh) : null;
      if (!refreshed) return unauthorized();
      accessToken = refreshed.access_token;
      upstream = await forward(request, path, body, accessToken);
    }
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'NETWORK_ERROR', message: '서버에 연결할 수 없습니다.' } },
      { status: 502 }
    );
  }
  if (!upstream) {
    return NextResponse.json({ success: false, error: { code: 'BAD_PATH', message: '잘못된 경로' } }, { status: 400 });
  }
  if (upstream.status === 401) return unauthorized();

  const res = new NextResponse(upstream.status === 204 ? null : await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json', 'Cache-Control': 'no-store' },
  });
  if (refreshed) setSessionCookies(res, refreshed as TokenPair);
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
