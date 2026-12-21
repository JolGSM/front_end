// 학습 세션(공부 중 화면) 도메인 타입

export type SessionStatus = '진행중' | '일시정지' | '종료';

export interface Session {
  id: string;
  status: SessionStatus;
  startedAt: string;
  endedAt: string | null;
  totalStudySeconds: number;
}

// AI-CV가 세션 중 감지하는 이벤트 카운트 (졸음/딴짓/정지)
export interface SessionStats {
  drowsyCount: number;
  distractedCount: number;
  awayCount: number;
}

// 세션 응답 — back_end/session-service/app/schemas/session.py
export interface SessionResponse {
  session_id: number;
  user_id: number;
  status: 'in_progress' | 'paused' | 'ended';
  started_at: string;
  paused_at: string | null;
  ended_at: string | null;
  total_study_seconds: number;
  created_at: string;
}
