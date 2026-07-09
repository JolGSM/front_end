// 인증 도메인 API — DataGSM OAuth 2.0 + PKCE 흐름
// 문서 3절: /auth/oauth/url → DataGSM 로그인 → /auth/oauth/callback → 토큰 발급

import { apiClient } from './client';
import { OAuthUrlResponse, TokenResponse } from '@/types/auth';
import { clearTokens, setTokens } from '@/lib/auth/token-storage';

// code_verifier는 콜백에서 1회만 쓰고 버리는 값이라 sessionStorage에 잠깐 보관
const CODE_VERIFIER_KEY = 'jolgsm_oauth_code_verifier';

// 1단계: 로그인 URL 발급받고 code_verifier 저장 후 DataGSM 로그인 페이지로 이동
export async function startOAuthLogin(): Promise<void> {
  const { url, code_verifier } = await apiClient<OAuthUrlResponse>('/auth/oauth/url');
  sessionStorage.setItem(CODE_VERIFIER_KEY, code_verifier);
  window.location.href = url;
}

// 2단계: DataGSM이 redirect_uri로 돌려준 code를 code_verifier와 함께 교환
export async function completeOAuthLogin(code: string): Promise<void> {
  const codeVerifier = sessionStorage.getItem(CODE_VERIFIER_KEY);
  if (!codeVerifier) {
    throw new Error('code_verifier가 없습니다. 로그인을 다시 시도해주세요.');
  }

  const tokens = await apiClient<TokenResponse>('/auth/oauth/callback', {
    method: 'POST',
    body: JSON.stringify({ code, code_verifier: codeVerifier }),
  });

  sessionStorage.removeItem(CODE_VERIFIER_KEY);
  setTokens(tokens.access_token, tokens.refresh_token);
}

export async function logout(): Promise<void> {
  try {
    await apiClient<void>('/auth/logout', { method: 'POST' });
  } finally {
    clearTokens();
  }
}
