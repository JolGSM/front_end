// 백엔드 공통 응답 포맷 { success, data } / { success, error }

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };
