// 백엔드 공통 응답 포맷 { success, data } / { success, error }

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };

// { success:false }일 때의 error.code/message와 HTTP 상태 코드를 그대로 담아 던지는 에러
// 코드별 분기(예: 401일 때만 재발급 시도, ROOM_INVALID_PASSWORD 등)가 필요해서 일반 Error 대신 사용
export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.code = code;
    this.status = status;
    this.name = 'ApiError';
  }
}

// 서버에 아예 닿지 못했거나(네트워크 오류) 응답이 공통 포맷이 아닐 때 쓰는 코드
export const NETWORK_ERROR = 'NETWORK_ERROR';
export const INVALID_RESPONSE = 'INVALID_RESPONSE';
