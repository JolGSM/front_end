// 세션 중 1초마다 지금 상태(집중/졸음/딴짓/정지)를 보고 같은 상태가 이어지면 구간을 늘리고, 바뀌면 새 구간을 추가
// 우선순위: 정지 > 졸음 > 딴짓 > 집중. 결과는 finish()로 받아 lib/utils/focus-timeline.ts로 저장

import { useCallback, useEffect, useRef } from 'react';
import { FocusSegment, FocusState } from '@/lib/utils/focus-timeline';

const TICK_MS = 1000;
const MIN_SEGMENT_MS = 1000; // 이보다 짧은 구간(재개 직후 남은 이전 판정 등 순간적인 깜빡임)은 앞 구간에 합침

// 짧은 구간을 앞 구간에 흡수하고, 같은 상태가 이웃하면 하나로 합침
function compact(segments: FocusSegment[]): FocusSegment[] {
  const out: FocusSegment[] = [];
  for (const seg of segments) {
    const last = out[out.length - 1];
    if (last && (seg.end - seg.start < MIN_SEGMENT_MS || last.state === seg.state)) {
      last.end = seg.end;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

interface Options {
  running: boolean; // 세션이 시작됐고 아직 끝나지 않음
  isPaused: boolean;
  isDrowsy: boolean;
  isDistracted: boolean;
}

export function useFocusTimeline({ running, isPaused, isDrowsy, isDistracted }: Options) {
  const segmentsRef = useRef<FocusSegment[]>([]);
  const stateRef = useRef<FocusState>('focus');
  const currentState: FocusState = isPaused ? 'paused' : isDrowsy ? 'drowsy' : isDistracted ? 'distraction' : 'focus';

  const record = useCallback(() => {
    const now = Date.now();
    const state = stateRef.current;
    const segments = segmentsRef.current;
    const last = segments[segments.length - 1];
    if (last && last.state === state) last.end = now;
    else if (last) segments.push({ state, start: last.end, end: now }); // 빈틈 없이 이어 붙임
    else segments.push({ state, start: now, end: now });
  }, []);

  useEffect(() => {
    if (!running) return;
    record();
    const timer = setInterval(record, TICK_MS);
    return () => clearInterval(timer);
  }, [running, record]);

  // 상태가 바뀌는 순간: 바뀌기 전 상태로 지금까지 마무리한 뒤 새 상태로 전환 (1초 오차를 줄임)
  useEffect(() => {
    if (running) record();
    stateRef.current = currentState;
    if (running) record();
  }, [currentState, running, record]);

  // 세션 종료 시 마지막 구간까지 마무리해서 돌려줌
  const finish = useCallback((): FocusSegment[] => {
    record();
    return compact(segmentsRef.current);
  }, [record]);

  return { finish };
}
