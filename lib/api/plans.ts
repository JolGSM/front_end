// 캘린더(일정) API — back_end/calendar-service/app/routers/calendar.py
// 목표 시간(goal_minutes)·중요도(priority)·완료(completed)는 백엔드에 저장됨.
// 완료가 아니면 status는 일정 시간과 현재 시각으로 계산 (화면은 useNow로 시간이 지날 때마다 다시 계산)

import { apiClient, withQuery } from './client';
import { Plan, PlanCreateInput, Priority } from '@/types/plan';
import { formatDuration, formatMinutes, parseDurationMinutes, toIsoDateTime } from '@/lib/utils/date';
import { getPlanStatus } from '@/lib/utils/plan-status';

export interface CalendarEventResponse {
  event_id: number;
  user_id: number;
  title: string;
  description?: string | null;
  start_at: string; // "2026-07-08T09:00:00"
  end_at: string;
  goal_minutes?: number | null;
  priority?: Priority;
  completed?: boolean;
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
    targetDuration: event.goal_minutes ? formatMinutes(event.goal_minutes) : formatDuration(startTime, endTime),
    priority: event.priority ?? DEFAULT_PRIORITY,
    status: event.completed ? '완료' : getPlanStatus({ date, startTime, endTime }, new Date()),
    completed: !!event.completed,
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
      goal_minutes: parseDurationMinutes(input.targetDuration),
      priority: input.priority,
    }),
  });

  return toPlan(event);
}

// 2.4 일정 수정
export async function updatePlan(id: string, input: PlanCreateInput): Promise<Plan> {
  const event = await apiClient<CalendarEventResponse>(`/calendar/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({
      title: input.title,
      start_at: toIsoDateTime(input.date, input.startTime),
      end_at: toIsoDateTime(input.date, input.endTime),
      goal_minutes: parseDurationMinutes(input.targetDuration),
      priority: input.priority,
    }),
  });

  return toPlan(event);
}

// 2.5 일정 삭제
export async function deletePlan(id: string): Promise<void> {
  await apiClient<Record<string, never>>(`/calendar/events/${id}`, { method: 'DELETE' });
}

// 일정 완료 표시 / 해제 — 실행률은 완료로 표시한 일정의 비율
export async function setPlanCompleted(id: string, completed: boolean): Promise<Plan> {
  return toPlan(
    await apiClient<CalendarEventResponse>(`/calendar/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed }),
    })
  );
}
