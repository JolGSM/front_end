// AI-CV(졸음/딴짓 감지) API — back_end/ai-service/app/routers/cv.py

import { apiClient } from './client';

export type CvEventType = 'drowsy' | 'distraction';

export interface CvSummary {
  drowsyCount: number;
  totalDrowsySeconds: number;
  distractionCount: number;
  totalDistractionSeconds: number;
}

interface CvSummaryResponse {
  drowsy_count: number;
  total_drowsy_seconds: number;
  distraction_count: number;
  total_distraction_seconds: number;
}

function toCvSummary(res: CvSummaryResponse): CvSummary {
  return {
    drowsyCount: res.drowsy_count,
    totalDrowsySeconds: res.total_drowsy_seconds,
    distractionCount: res.distraction_count,
    totalDistractionSeconds: res.total_distraction_seconds,
  };
}

// 4.1 감지 이벤트 기록
export async function recordCvEvent(
  sessionId: string,
  eventType: CvEventType,
  startTime: string,
  endTime: string
): Promise<{ id: string; durationSeconds: number }> {
  const res = await apiClient<{ id: number; event_type: CvEventType; duration_seconds: number }>(
    `/ai/cv/sessions/${sessionId}/events`,
    {
      method: 'POST',
      body: JSON.stringify({ event_type: eventType, start_time: startTime, end_time: endTime }),
    }
  );
  return { id: String(res.id), durationSeconds: res.duration_seconds };
}

// 4.2 세션 CV 통계
export async function fetchSessionCvSummary(sessionId: string): Promise<CvSummary> {
  return toCvSummary(await apiClient<CvSummaryResponse>(`/ai/cv/sessions/${sessionId}/summary`));
}

// 4.3 사용자 전체 CV 통계
// range를 주면 그 기간(KST 날짜, 양끝 포함)만 집계 — 이번 주 공부 시간과 기간을 맞출 때 사용
export async function fetchUserCvSummary(
  userId: string,
  range?: { startDate: string; endDate: string }
): Promise<CvSummary> {
  const query = range ? `?start_date=${range.startDate}&end_date=${range.endDate}` : '';
  return toCvSummary(await apiClient<CvSummaryResponse>(`/ai/cv/users/${userId}/summary${query}`));
}
