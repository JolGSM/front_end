// AI 피드백(AI-LLM) 히스토리 API
// ⚠️ 응답 필드명은 문서에 없어 프론트 도메인 타입과 비슷한 snake_case로 추정.
// type 값은 엔드포인트 경로(/feedback/schedule, /feedback/session, /feedback/daily)와 맞춰 영문으로 추정.

import { apiClient } from './client';
import { Feedback, FeedbackType } from '@/types/feedback';

interface FeedbackResponse {
  id: string;
  type: string; // "schedule" | "session" | "daily" 로 추정
  title: string;
  message: string;
  created_at: string;
}

const TYPE_FROM_BACKEND: Record<string, FeedbackType> = {
  schedule: '사전',
  session: '세션',
  daily: '일일',
};

const TYPE_TO_BACKEND: Record<FeedbackType, string> = {
  사전: 'schedule',
  세션: 'session',
  일일: 'daily',
};

function toDateLabel(isoDateTime: string): string {
  return isoDateTime.slice(0, 10).replace(/-/g, '.');
}

function toFeedback(res: FeedbackResponse): Feedback {
  return {
    id: res.id,
    type: TYPE_FROM_BACKEND[res.type] ?? '세션',
    date: toDateLabel(res.created_at),
    title: res.title,
    message: res.message,
  };
}

// 피드백 히스토리 조회 (type 미지정 시 전체)
export async function fetchFeedbackHistory(type?: FeedbackType): Promise<Feedback[]> {
  const query = type ? `?type=${TYPE_TO_BACKEND[type]}&page=1&size=20` : '?page=1&size=20';
  const res = await apiClient<FeedbackResponse[]>(`/ai/llm/feedback${query}`);
  return res.map(toFeedback);
}
