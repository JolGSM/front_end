// 성취 페이지용 임의 목업 데이터
// ⚠️ 연속 최고 기록/요일별 완료 여부/뱃지 목록은 dashboard-service 응답 스키마가 문서에 없어서 고정값 사용 중.
// 현재 연속 학습일(streakDays)만 GET /streaks로 실제 연동됨 (lib/api/users.ts의 fetchStreakDays)

import { AchievementBadge, WeekdayStreakDay } from '@/types/achievement';

export const MOCK_LONGEST_STREAK = 21;

export const MOCK_WEEKLY_STREAK: WeekdayStreakDay[] = [
  { day: '월', completed: true },
  { day: '화', completed: true },
  { day: '수', completed: true },
  { day: '목', completed: true },
  { day: '금', completed: true },
  { day: '토', completed: true },
  { day: '일', completed: false },
];

export const MOCK_BADGES: AchievementBadge[] = [
  { id: 'streak-7', emoji: '🔥', label: '7일 연속', description: '스트릭 달성', earned: true },
  { id: 'early-bird', emoji: '🌅', label: '얼리버드', description: '오전 세션 10회', earned: true },
  { id: 'perfect-day', emoji: '🎯', label: '완벽한 하루', description: '실행률 100%', earned: true },
  { id: 'hours-100', emoji: '⏱️', label: '100시간', description: '누적 학습시간', earned: true },
  { id: 'focus-king', emoji: '🧘', label: '집중왕', description: '집중률 95%+', earned: true },
  { id: 'night-owl', emoji: '🌙', label: '올빼미', description: '심야 세션 10회', earned: false },
  { id: 'study-together', emoji: '👥', label: '함께 공부', description: '스터디룸 10회', earned: false },
  { id: 'master-30', emoji: '🏆', label: '30일 마스터', description: '30일 연속 달성', earned: false },
];
