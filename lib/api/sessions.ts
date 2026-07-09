// 세션 도메인 API
// ⚠️ 문서(8절)에 URL/Method는 명시돼 있지만 요청/응답 바디 필드명은 없어서,
// 캘린더 연동(title/start_at 등 snake_case) 관례를 따라 추정한 값입니다. 백엔드 확정되면 필드명만 맞추면 됩니다.

import { apiClient } from './client';
import { Session, SessionResponse, SessionStatus } from '@/types/session';

const STATUS_MAP: Record<string, SessionStatus> = {
  in_progress: '진행중',
  paused: '일시정지',
  ended: '종료',
};

function toSession(res: SessionResponse, fallbackTargetDuration: string): Session {
  return {
    id: res.id,
    title: res.title,
    targetDuration: res.target_duration ?? fallbackTargetDuration,
    status: (res.status ? STATUS_MAP[res.status] : undefined) ?? '진행중',
  };
}

// 세션 시작
export async function startSession(title: string, targetDuration: string): Promise<Session> {
  const res = await apiClient<SessionResponse>('/sessions', {
    method: 'POST',
    body: JSON.stringify({ title, target_duration: targetDuration }),
  });
  return toSession(res, targetDuration);
}

export async function pauseSession(sessionId: string): Promise<void> {
  await apiClient<void>(`/sessions/${sessionId}/pause`, { method: 'POST' });
}

export async function resumeSession(sessionId: string): Promise<void> {
  await apiClient<void>(`/sessions/${sessionId}/resume`, { method: 'POST' });
}

export async function endSession(sessionId: string): Promise<void> {
  await apiClient<void>(`/sessions/${sessionId}/end`, { method: 'POST' });
}
