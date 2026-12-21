// 일정 상태를 "지금 시각"과 일정 시간으로 계산
// 백엔드 일정(calendar-service)에는 상태 필드가 없어서 프론트에서 판단함
// - 시작 전: 예정 / 시작~종료 사이: 진행중 / 종료 시간이 지남: 종료
// "완료"는 실제로 공부를 끝냈다는 뜻이라 시간만으로 정하지 않음 (실행률의 완료 수는 백엔드가 종료된 세션으로 계산)

import { Plan, PlanStatus } from '@/types/plan';

// "2026-12-21" + "09:30" → 내 PC(폰) 시간대 기준 Date
function toLocalDate(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

export function getPlanStatus(plan: Pick<Plan, 'date' | 'startTime' | 'endTime'>, now: Date): PlanStatus {
  const start = toLocalDate(plan.date, plan.startTime);
  const end = toLocalDate(plan.date, plan.endTime);
  if (now < start) return '예정';
  if (now < end) return '진행중';
  return '종료';
}
