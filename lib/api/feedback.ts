// AI 피드백(AI-LLM) API — back_end/ai-service/app/routers/llm.py
// 5.1/5.3은 POST라 호출할 때마다 LLM 생성이 일어남 → 화면 진입 시 자동 호출하지 말고 사용자가 요청할 때만 부를 것

import { apiClient, withQuery } from './client';
import { parseServerTime, toLocalDateString } from '@/lib/utils/date';
import { Feedback, FeedbackType } from '@/types/feedback';

export interface ScheduleFeedbackContent {
  summary: string;
  suggestions: string[];
}

export interface SessionFeedbackContent {
  summary: string;
  analysis: string;
  advice: string;
}

export interface DailyFeedbackContent {
  execution_summary: string;
  pattern_analysis: string;
  tomorrow_suggestion: string;
}

interface FeedbackEnvelope<C> {
  feedback_id: number;
  status: string; // "completed" 등
  content: C;
}

// 히스토리 원소 — back_end/ai-service/app/services/llm_service.py get_history()
interface FeedbackHistoryItem extends FeedbackEnvelope<Record<string, unknown>> {
  feedback_type: 'schedule' | 'session' | 'daily';
  created_at: string;
}

interface FeedbackHistoryResponse {
  feedbacks: FeedbackHistoryItem[];
  page: number;
  size: number;
  total: number;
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

const TITLE_BY_TYPE: Record<FeedbackType, string> = {
  사전: '일정 사전 피드백',
  세션: '세션 피드백',
  일일: '하루 종합 피드백',
};

// content 객체의 문자열/문자열 배열 값을 읽기 좋은 한 덩어리 문장으로 합침
export function contentToMessage(content: Record<string, unknown> | null | undefined): string {
  if (!content) return '';
  return Object.values(content)
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
    .join('\n');
}

function omitKey(obj: Record<string, unknown>, key: string): Record<string, unknown> {
  const rest = { ...obj };
  delete rest[key];
  return rest;
}

function toFeedback(item: FeedbackHistoryItem, fallbackType?: FeedbackType): Feedback {
  const type = TYPE_FROM_BACKEND[item.feedback_type] ?? fallbackType ?? '세션';
  const summary = typeof item.content?.summary === 'string' ? item.content.summary : undefined;
  return {
    id: String(item.feedback_id),
    type,
    date: item.created_at ? toLocalDateString(parseServerTime(item.created_at)).replace(/-/g, '.') : '',
    title: summary ?? TITLE_BY_TYPE[type],
    // 제목으로 쓴 summary는 본문("자세히 보기")에서 빼서 같은 문장이 두 번 나오지 않게 함
    message: contentToMessage(summary ? omitKey(item.content, 'summary') : item.content),
  };
}

// 5.1 일정 사전 피드백 생성
export async function requestScheduleFeedback(date: string): Promise<ScheduleFeedbackContent> {
  const res = await apiClient<FeedbackEnvelope<ScheduleFeedbackContent>>('/ai/llm/feedback/schedule', {
    method: 'POST',
    body: JSON.stringify({ date }),
  });
  return res.content;
}

// 5.2 세션 피드백 조회
export async function fetchSessionFeedback(sessionId: string): Promise<SessionFeedbackContent> {
  const res = await apiClient<FeedbackEnvelope<SessionFeedbackContent>>(`/ai/llm/feedback/session/${sessionId}`);
  return res.content;
}

// 5.3 하루 종합 피드백 생성
export async function requestDailyFeedback(date: string): Promise<DailyFeedbackContent> {
  const res = await apiClient<FeedbackEnvelope<DailyFeedbackContent>>('/ai/llm/feedback/daily', {
    method: 'POST',
    body: JSON.stringify({ date }),
  });
  return res.content;
}

// 5.4 피드백 히스토리 (type 미지정 시 전체)
export async function fetchFeedbackHistory(
  type?: FeedbackType,
  page = 1,
  size = 20
): Promise<{ feedbacks: Feedback[]; total: number }> {
  const res = await apiClient<FeedbackHistoryResponse>(
    withQuery('/ai/llm/feedback', { type: type ? TYPE_TO_BACKEND[type] : undefined, page, size })
  );
  return { feedbacks: res.feedbacks.map((f) => toFeedback(f, type)), total: res.total };
}

// AI 피드백 생성 실패 사유를 사용자 문구로 변환 (ai-service가 llm-agent(Ollama) 호출에 실패한 경우 등)
export function aiErrorMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  switch (code) {
    case 'AI_NOT_CONFIGURED':
      return 'AI 서버 설정이 되어 있지 않습니다';
    case 'AI_SERVICE_UNAVAILABLE':
      return 'AI 서버에 연결할 수 없거나 응답이 늦습니다. 잠시 후 다시 시도해주세요';
    case 'NETWORK_ERROR':
      return '서버에 연결할 수 없습니다';
    default:
      return 'AI 피드백을 만들지 못했습니다';
  }
}
