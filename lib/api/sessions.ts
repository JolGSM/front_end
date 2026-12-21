// 학습 세션 API — back_end/session-service/app/routers/sessions.py
// 시작/일시정지/재개/종료 모두 Request Body 없음

import { apiClient } from './client';
import { Session, SessionResponse, SessionStatus } from '@/types/session';

const STATUS_MAP: Record<SessionResponse['status'], SessionStatus> = {
  in_progress: '진행중',
  paused: '일시정지',
  ended: '종료',
};

function toSession(res: SessionResponse): Session {
  return {
    id: String(res.session_id),
    status: STATUS_MAP[res.status] ?? '진행중',
    startedAt: res.started_at,
    endedAt: res.ended_at,
    totalStudySeconds: res.total_study_seconds,
  };
}

// 3.1 세션 시작 — 409 SESSION_ALREADY_IN_PROGRESS 가능
export async function startSession(): Promise<Session> {
  return toSession(await apiClient<SessionResponse>('/sessions', { method: 'POST' }));
}

// 3.2 일시정지
export async function pauseSession(sessionId: string): Promise<Session> {
  return toSession(await apiClient<SessionResponse>(`/sessions/${sessionId}/pause`, { method: 'POST' }));
}

// 3.3 재개
export async function resumeSession(sessionId: string): Promise<Session> {
  return toSession(await apiClient<SessionResponse>(`/sessions/${sessionId}/resume`, { method: 'POST' }));
}

// 3.4 종료 — 응답의 total_study_seconds가 실제 공부 시간(일시정지 제외)
export async function endSession(sessionId: string): Promise<Session> {
  return toSession(await apiClient<SessionResponse>(`/sessions/${sessionId}/end`, { method: 'POST' }));
}

// 3.5 단건 조회
export async function fetchSession(sessionId: string): Promise<Session> {
  return toSession(await apiClient<SessionResponse>(`/sessions/${sessionId}`));
}

// 3.6 목록 조회
export async function fetchSessions(): Promise<Session[]> {
  return (await apiClient<SessionResponse[]>('/sessions')).map(toSession);
}
