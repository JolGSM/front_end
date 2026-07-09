// 캘린더(일정) 도메인 API
// 문서 8절에 GET/PATCH/DELETE까지 전부 확정 엔드포인트로 나와서 목업 배열 없이 전부 실제 호출로 전환함.
// ⚠️ 다만 백엔드 일정 스키마엔 targetDuration/priority가 없어서(POST 요청 필드가 title/start_at/end_at뿐),
// 이 두 값은 계속 프론트에서만 관리되는 값 — 조회 시엔 시간 차이로 targetDuration을 역산하고 priority는 기본값으로 채움.

import { apiClient } from './client';
import { Plan, PlanCreateInput, Priority } from '@/types/plan';
import { formatDuration, toIsoDateTime } from '@/lib/utils/date';

interface CalendarEventResponse {
  id: string;
  title: string;
  start_at: string; // "2026-07-07T09:00:00"
  end_at: string;
  status?: string;
}

const DEFAULT_PRIORITY: Priority = '보통';

const STATUS_MAP: Record<string, Plan['status']> = {
  completed: '완료',
  in_progress: '진행중',
  scheduled: '예정',
};

function toTimeString(isoDateTime: string): string {
  return isoDateTime.slice(11, 16); // "...T09:00:00" → "09:00"
}

function toPlan(event: CalendarEventResponse): Plan {
  const startTime = toTimeString(event.start_at);
  const endTime = toTimeString(event.end_at);
  return {
    id: event.id,
    title: event.title,
    startTime,
    endTime,
    targetDuration: formatDuration(startTime, endTime),
    priority: DEFAULT_PRIORITY,
    status: (event.status ? STATUS_MAP[event.status] : undefined) ?? '예정',
    date: event.start_at.slice(0, 10),
  };
}

// 오늘(선택한 날짜) 일정 조회
export async function fetchPlansByDate(date: string): Promise<Plan[]> {
  const events = await apiClient<CalendarEventResponse[]>(`/calendar/events?date=${date}`);
  return events.map(toPlan);
}

// 일정 생성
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

// 일정 수정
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

// 일정 삭제
export async function deletePlan(id: string): Promise<void> {
  await apiClient<void>(`/calendar/events/${id}`, { method: 'DELETE' });
}
