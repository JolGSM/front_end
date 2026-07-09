// 학습 세션(공부 중 화면) 도메인 타입

export type SessionStatus = '진행중' | '일시정지' | '종료';

export interface Session {
  id: string;
  title: string;
  targetDuration: string; // "1시간 30분" (표시용)
  status: SessionStatus;
}

// AI-CV가 세션 중 감지하는 이벤트 카운트 (졸음/딴짓/정지)
export interface SessionStats {
  drowsyCount: number;
  distractedCount: number;
  awayCount: number;
}

// 세션 시작(POST /sessions) 응답 — 문서에 필드명이 명시돼 있지 않아 캘린더(snake_case) 관례로 추정
export interface SessionResponse {
  id: string;
  title: string;
  target_duration?: string;
  status?: string;
}
