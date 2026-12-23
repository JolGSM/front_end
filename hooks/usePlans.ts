// 일정 데이터를 가져오고 변경하는 훅
// React Query가 로딩/에러/캐싱을 대신 관리 → 컴포넌트는 결과만 받아서 씀
// 일정을 바꾸면 ['plans'] 전체를 무효화 — 선택한 날 목록과 달력의 "일정 있는 날" 점이 함께 갱신됨

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPlan, deletePlan, fetchPlansByDate, setPlanCompleted, updatePlan } from '@/lib/api/plans';
import { PlanCreateInput } from '@/types/plan';

// 오늘(선택한 날짜) 일정 조회
export function usePlansByDate(
  date: string,
  options?: { enabled?: boolean; refetchInterval?: number; refetchIntervalInBackground?: boolean }
) {
  return useQuery({
    ...options,
    queryKey: ['plans', date],
    queryFn: () => fetchPlansByDate(date),
  });
}

// 일정이 있는 날짜 목록 (달력 점 표시용) — 날짜 없이 조회하면 내 일정 전체가 옴
export function usePlanDates(): string[] {
  const { data } = useQuery({
    queryKey: ['plans', 'all'],
    queryFn: () => fetchPlansByDate(),
    staleTime: 60_000,
  });
  return [...new Set((data ?? []).map((p) => p.date))];
}

// 일정 생성
export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
  });
}

// 일정 수정
export function useUpdatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlanCreateInput }) => updatePlan(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] }); // 날짜를 바꿔 옮긴 경우 이전 날짜 목록도 갱신
    },
  });
}

// 일정 삭제
export function useDeletePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
  });
}

// 일정 완료 표시 / 해제 (대시보드 실행률은 화면에 들어올 때 다시 불러옴)
export function useSetPlanCompleted() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean }) => setPlanCompleted(id, completed),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
  });
}
