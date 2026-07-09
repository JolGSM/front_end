// 성취(업적) 페이지 도메인 타입

export interface AchievementBadge {
  id: string;
  emoji: string;
  label: string;
  description: string;
  earned: boolean; // false면 아직 못 딴 뱃지 — 흐리게 표시
}

export interface WeekdayStreakDay {
  day: string; // "월" ~ "일"
  completed: boolean;
}
