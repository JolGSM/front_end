// 캘린더(일정) API — back_end/calendar-service/app/routers/calendar.py
// ⚠️ 백엔드 일정 스키마엔 targetDuration/priority/status가 없음 —
// targetDuration은 시작/종료 시간 차이로 역산하고, priority는 기본값, status는 일정 시간과 현재 시각으로 계산.
// (화면은 useNow로 시간이 지날 때마다 상태를 다시 계산함)

import { apiClient, withQuery } from './client';
import { Plan, PlanCreateInput, Priority } from '@/types/plan';
import { formatDuration, toIsoDateTime } from '@/lib/utils/date';
import { getPlanStatus } from '@/lib/utils/plan-status';

export interface CalendarEventResponse {
  event_id: number;
  user_id: number;
  title: string;
  description?: string | null;
  start_at: string; // "2026-07-08T09:00:00"
  end_at: string;
  created_at: string;
  updated_at: string;
}

const DEFAULT_PRIORITY: Priority = '보통';

function toTimeString(isoDateTime: string): string {
  return isoDateTime.slice(11, 16); // "...T09:00:00" → "09:00"
}

function toPlan(event: CalendarEventResponse): Plan {
  const startTime = toTimeString(event.start_at);
  const endTime = toTimeString(event.end_at);
  const date = event.start_at.slice(0, 10);
  return {
    id: String(event.event_id),
    title: event.title,
    startTime,
    endTime,
    targetDuration: formatDuration(startTime, endTime),
    priority: DEFAULT_PRIORITY,
    status: getPlanStatus({ date, startTime, endTime }, new Date()),
    date,
  };
}

// 2.2 일정 목록 조회 — date 없으면 전체
export async function fetchPlansByDate(date?: string): Promise<Plan[]> {
  const events = await apiClient<CalendarEventResponse[]>(withQuery('/calendar/events', { date }));
  return events.map(toPlan);
}

// 2.3 일정 단건 조회
export async function fetchPlan(id: string): Promise<Plan> {
  return toPlan(await apiClient<CalendarEventResponse>(`/calendar/events/${id}`));
}

// 2.1 일정 등록
export async function createPlan(input: PlanCreateInput): Promise<Plan> {
  const event = await apiClient<CalendarEventResponse>('/calendar/events', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title,
      start_at: toIsoDateTime(input.date, input.startTime),
      end_at: toIsoDateTime(input.date, input.endTime),
    }),
  });

  // targetDuration/priority는 백엔드가 모르는 값이라 프론트 입력값으로 보정
  return { ...toPlan(event), targetDuration: input.targetDuration, priority: input.priority };
}

// 2.4 일정 수정
export async function updatePlan(id: string, input: PlanCreateInput): Promise<Plan> {
  const event = await apiClient<CalendarEventResponse>(`/calendar/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      title: input.title,
      start_at: toIsoDateTime(input.date, input.startTime),
      end_at: toIsoDateTime(input.date, input.endTime),
    }),
  });

  return { ...toPlan(event), targetDuration: input.targetDuration, priority: input.priority };
}

// 2.5 일정 삭제
export async function deletePlan(id: string): Promise<void> {
  await apiClient<Record<string, never>>(`/calendar/events/${id}`, { method: 'DELETE' });
}
