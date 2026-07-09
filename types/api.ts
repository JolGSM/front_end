// 백엔드 공통 응답 포맷 { success, data } / { success, error }

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

// { success:false }일 때의 error.code/message를 그대로 담아 던지는 에러
// 코드별 분기(예: AUTH_TOKEN_INVALID일 때만 재발급 시도)가 필요해서 일반 Error 대신 사용
export class ApiError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'ApiError';
  }
}
