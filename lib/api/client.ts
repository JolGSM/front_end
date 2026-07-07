// 모든 API 요청이 공통으로 거쳐가는 함수
// baseURL 붙이기, 토큰 자동 첨부, {success, data} 파싱을 여기 한 곳에서만 처리

import { ApiResponse } from '@/types/api';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL + '/api/v1';

export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('token');

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  const json: ApiResponse<T> = await res.json();

  if (!json.success) {
    // 실패 시 { code, message } 형태의 에러를 던짐 → 훅에서 catch해서 처리
    throw new Error(json.error.message);
  }

  return json.data;
}