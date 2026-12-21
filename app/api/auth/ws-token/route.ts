// 실시간 연결(스터디룸 WebSocket, 졸음 감지 헬퍼)용 액세스 토큰
// WebSocket은 쿠키·헤더로 인증할 수 없고 주소의 ?token= 으로만 받으므로, 이 용도에 한해 짧게 사는 액세스 토큰만 내려줌
// (오래 사는 리프레시 토큰은 절대 브라우저로 나가지 않음)
import { NextRequest, NextResponse } from 'next/server';
import { getUsableAccessToken, setSessionCookies, unauthorized } from '@/lib/server/session';

export async function GET(request: NextRequest) {
  const { accessToken, refreshed } = await getUsableAccessToken(request);
  if (!accessToken) return unauthorized();
  const res = NextResponse.json({ success: true, data: { token: accessToken } });
  res.headers.set('Cache-Control', 'no-store');
  if (refreshed) setSessionCookies(res, refreshed);
  return res;
}
