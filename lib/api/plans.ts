// 캘린더(일정) 도메인 API만 모아두는 파일
// ⚠️ 임시: calendar-service 백엔드가 아직 없어서, 지금은 메모리 배열로 흉내낸 목업으로
// 조회/등록/수정/삭제를 처리함. 백엔드 완성되면 각 함수 내부만 apiClient 호출로 교체하면 됨
// (등록/수정 시 ISO 8601 변환은 toIsoDateTime 참고: `${date}T${startTime}:00+09:00`)

import { Plan, PlanCreateInput } from '@/types/plan';
import { formatDuration } from '@/lib/utils/date';

let mockPlans: Plan[] = [
  { id: '1', title: '수학 미적분', startTime: '09:00', endTime: '10:30', targetDuration: '1시간 30분', priority: '높음', status: '완료', date: '2026-07-07' },
  { id: '2', title: '영어 독해', startTime: '11:00', endTime: '12:30', targetDuration: '1시간 30분', priority: '보통', status: '완료', date: '2026-07-07' },
  { id: '3', title: '물리 역학', startTime: '14:00', endTime: '15:30', targetDuration: '1시간 30분', priority: '높음', status: '진행중', date: '2026-07-07' },
  { id: '4', title: '화학 유기', startTime: '16:00', endTime: '17:00', targetDuration: '1시간', priority: '보통', status: '예정', date: '2026-07-07' },
  { id: '5', title: '국어 문학', startTime: '19:00', endTime: '20:00', targetDuration: '1시간', priority: '낮음', status: '예정', date: '2026-07-07' },
];
let nextId = mockPlans.length + 1;

// 실제 네트워크 호출처럼 약간의 지연을 흉내냄
function simulateDelay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 200));
}

// 오늘(선택한 날짜) 일정 조회
export async function fetchPlansByDate(date: string): Promise<Plan[]> {
  return simulateDelay(mockPlans.filter((p) => p.date === date));
}

// 일정 생성
export async function createPlan(input: PlanCreateInput): Promise<Plan> {
  const plan: Plan = {
    id: String(nextId++),
    title: input.title,
    startTime: input.startTime,
    endTime: input.endTime,
    targetDuration: formatDuration(input.startTime, input.endTime),
    priority: input.priority,
    status: '예정',
    date: input.date,
  };
  mockPlans = [...mockPlans, plan];
  return simulateDelay(plan);
}

// 일정 수정
export async function updatePlan(id: string, input: PlanCreateInput): Promise<Plan> {
  const existing = mockPlans.find((p) => p.id === id);
  const updated: Plan = {
    id,
    title: input.title,
    startTime: input.startTime,
    endTime: input.endTime,
    targetDuration: formatDuration(input.startTime, input.endTime),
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
