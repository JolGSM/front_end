// 백엔드에서 오는 일정(Plan) 데이터의 모양을 미리 정의해두는 파일
// 컴포넌트나 훅에서 이 타입을 가져다 쓰면 자동완성도 되고, 오타로 인한 버그도 막아줌

export type Priority = '높음' | '보통' | '낮음';       // 일정 중요도
// 일정 진행 상태 — 예정/진행중/종료는 시간으로 계산(lib/utils/plan-status.ts), 완료는 실제 완료 정보가 생기면 사용
export type PlanStatus = '예정' | '진행중' | '종료' | '완료';

export interface Plan {
  id: string;
  title: string;
  startTime: string;       // "09:00" 형태 (표시용으로 이미 변환된 값이라고 가정)
  endTime: string;         // "10:30"
  targetDuration: string;  // "1시간 30분" (실제 시간과 별개로 사용자가 직접 입력하는 목표 시간)
  priority: Priority;
  status: PlanStatus;
  completed: boolean;      // 사용자가 "완료"로 표시했는지 (실행률 계산에 쓰임)
  date: string;            // "2026-07-07" (연-월-일)
}

// "새 일정 등록" 폼에서 입력받는 값 (날짜는 선택된 날짜를 그대로 사용)
export interface PlanCreateInput {
  title: string;
  date: string;            // "2026-07-07"
  startTime: string;       // "09:00"
  endTime: string;         // "10:30"
  targetDuration: string;  // "1시간 30분"
  priority: Priority;
}