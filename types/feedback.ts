// AI 피드백 도메인 타입 — AI-LLM 5.1~5.4 (사전/세션/일일 피드백, 히스토리)의 3가지 유형

export type FeedbackType = '사전' | '세션' | '일일';

export interface Feedback {
  id: string;
  type: FeedbackType;
  date: string; // "2026.07.07"
  title: string;
  message: string;
}
