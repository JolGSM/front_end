// 세션 집중 타임라인 — 세션 화면에서 1초마다 상태(집중/졸음/딴짓/정지)를 기록해 두고 요약 화면에서 막대로 그림
// ⚠️ 백엔드에 감지 이벤트 목록·정지 구간을 돌려주는 API가 없어서(요약 통계만 있음) 브라우저 sessionStorage에 잠깐 저장
//    → 세션을 끝낸 같은 탭의 요약 화면에서만 보임 (피드백 기록 등 나중에 다시 열면 없음)

export type FocusState = 'focus' | 'drowsy' | 'distraction' | 'paused';

export interface FocusSegment {
  state: FocusState;
  start: number; // epoch ms
  end: number; // epoch ms
}

const key = (sessionId: string | null) => `jolgsm_focus_timeline:${sessionId ?? 'local'}`;

export function saveFocusTimeline(sessionId: string | null, segments: FocusSegment[]): void {
  if (segments.length === 0) return;
  try {
    sessionStorage.setItem(key(sessionId), JSON.stringify(segments));
  } catch {}
}

export function loadFocusTimeline(sessionId: string | null): FocusSegment[] {
  try {
    const raw = sessionStorage.getItem(key(sessionId));
    const parsed = raw ? (JSON.parse(raw) as FocusSegment[]) : [];
    return Array.isArray(parsed) ? parsed.filter((s) => s && s.end >= s.start) : [];
  } catch {
    return [];
  }
}
