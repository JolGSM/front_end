// 일정 데이터를 가져오고 변경하는 훅
// React Query가 로딩/에러/캐싱을 대신 관리 → 컴포넌트는 결과만 받아서 씀
// 달력 격자는 이 훅을 쓰지 않음 (fetch 없이 그려짐) — 오늘의 일정 패널에서만 사용

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPlan, deletePlan, fetchPlansByDate, updatePlan } from '@/lib/api/plans';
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

// 일정 생성
export function useCreatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPlan,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['plans', variables.date] });
    },
  });
}

// 일정 수정
export function useUpdatePlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PlanCreateInput }) => updatePlan(id, input),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['plans', variables.input.date] });
    },
  });
}

// 일정 삭제 (현재 보고 있는 날짜 기준으로 캐시 무효화)
export function useDeletePlan(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePlan,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans', date] });
    },
  });
}
