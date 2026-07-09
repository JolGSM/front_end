// 인증(OAuth 2.0 + PKCE) 도메인 타입

export interface OAuthUrlResponse {
  url: string;
  code_verifier: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}
