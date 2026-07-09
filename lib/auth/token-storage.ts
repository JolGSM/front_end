// 액세스/리프레시 토큰 저장소
// ⚠️ 문서상 refresh_token은 httpOnly 쿠키 권장이지만, 백엔드가 쿠키로 내려주는지 아직 미확인이라
// 우선 access_token/refresh_token 둘 다 sessionStorage에 저장 (탭 닫으면 로그아웃)

const ACCESS_TOKEN_KEY = 'jolgsm_access_token';
const REFRESH_TOKEN_KEY = 'jolgsm_refresh_token';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setTokens(accessToken: string, refreshToken: string): void {
  sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearTokens(): void {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isLoggedIn(): boolean {
  return !!getAccessToken();
}
