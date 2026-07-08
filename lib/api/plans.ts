// 캘린더(일정) 도메인 API만 모아두는 파일
// ⚠️ 임시: calendar-service 백엔드가 조회/수정/삭제는 아직 없어서 메모리 배열로 흉내낸 목업으로 처리함.
// 등록(POST /calendar/events)만 실제 엔드포인트가 확정돼서 실제 호출로 연결함.

import { apiClient } from './client';
import { Plan, PlanCreateInput } from '@/types/plan';
import { toIsoDateTime } from '@/lib/utils/date';

let mockPlans: Plan[] = [];

// 실제 네트워크 호출처럼 약간의 지연을 흉내냄
function simulateDelay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 200));
}

// 오늘(선택한 날짜) 일정 조회
export async function fetchPlansByDate(date: string): Promise<Plan[]> {
  return simulateDelay(mockPlans.filter((p) => p.date === date));
}

// 일정 생성 (calendar-service: POST /calendar/events)
// 요청 필드: title, start_at, end_at — targetDuration/priority는 이 요청에 포함하지 않음
export async function createPlan(input: PlanCreateInput): Promise<Plan> {
  const plan = await apiClient<Plan>('/calendar/events', {
    method: 'POST',
    body: JSON.stringify({
      title: input.title,
      start_at: toIsoDateTime(input.date, input.startTime),
      end_at: toIsoDateTime(input.date, input.endTime),
    }),
  });

  // 조회(GET)는 아직 목업이라, 방금 만든 일정도 오늘의 일정 목록에 바로 보이도록 목업 배열에도 반영
  // targetDuration/priority는 요청에 없는 필드라 응답에 없을 수 있어 프론트 입력값으로 보정
  const created: Plan = {
    ...plan,
    targetDuration: plan.targetDuration ?? input.targetDuration,
    priority: plan.priority ?? input.priority,
  };
  mockPlans = [...mockPlans, created];
  return created;
}

// 일정 수정
export async function updatePlan(id: string, input: PlanCreateInput): Promise<Plan> {
  const existing = mockPlans.find((p) => p.id === id);
  const updated: Plan = {
    id,
    title: input.title,
    startTime: input.startTime,
    endTime: input.endTime,
    targetDuration: input.targetDuration,
    priority: input.priority,
    status: existing?.status ?? '예정',
    date: input.date,
  };
  mockPlans = mockPlans.map((p) => (p.id === id ? updated : p));
  return simulateDelay(updated);
}

// 일정 삭제
export async function deletePlan(id: string): Promise<void> {
  mockPlans = mockPlans.filter((p) => p.id !== id);
  return simulateDelay(undefined);
}
