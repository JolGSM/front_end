// 일정 상태를 "지금 시각"과 일정 시간으로 계산
// 백엔드 일정(calendar-service)에는 상태 필드가 없어서 프론트에서 판단함
// - 시작 전: 예정 / 시작~종료 사이: 진행중 / 종료 시간이 지남: 종료
// "완료"는 실제로 공부를 끝냈다는 뜻이라 시간만으로 정하지 않음 (실행률의 완료 수는 백엔드가 종료된 세션으로 계산)

import type { Plan, PlanStatus } from '@/types/plan';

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

export const PLAN_ALARM_LEAD_MS = 10 * 60_000; // 시작 10분 전부터
const START_ALARM_WINDOW_MS = 10 * 60_000; // 절전 등으로 늦게 확인해도 시작 후 10분까지는 알림

// 지금 울려야 할 일정 알람 (없으면 null). 시작 시각이 바뀌면 key도 바뀌어 다시 울림
export function getPlanAlarm(
  plan: Pick<Plan, 'id' | 'title' | 'date' | 'startTime' | 'endTime'>,
  now: Date
): { key: string; title: string; body: string } | null {
  const untilStart = toLocalDate(plan.date, plan.startTime).getTime() - now.getTime();
  const key = `plan:${plan.id}:${plan.date}T${plan.startTime}`;
  if (untilStart > PLAN_ALARM_LEAD_MS) return null;
  if (untilStart > 0) {
    return { key: `${key}:before`, title: plan.title, body: `${Math.ceil(untilStart / 60_000)}분 뒤에 시작해요. (${plan.startTime})` };
  }
  if (-untilStart >= START_ALARM_WINDOW_MS || now >= toLocalDate(plan.date, plan.endTime)) return null;
  return { key: `${key}:start`, title: plan.title, body: `시작할 시간이에요. (${plan.startTime} - ${plan.endTime})` };
}
