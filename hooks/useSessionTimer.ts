// 학습 세션 화면의 타이머
// 백엔드 없이 프론트에서 1초마다 증가시키는 로컬 타이머
// - elapsedSeconds(실제 공부 시간): 일시정지 중엔 멈춤
// - totalSeconds(총 세션 시간): 일시정지와 무관하게 세션 시작부터 계속 흐름

'use client';
import { useCallback, useEffect, useState } from 'react';
import { formatElapsedTime } from '@/lib/utils/date';

export function useSessionTimer() {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const totalTimer = setInterval(() => {
      setTotalSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => clearInterval(totalTimer);
  }, []);

  useEffect(() => {
    if (isPaused) return;

    const activeTimer = setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => clearInterval(activeTimer);
  }, [isPaused]);

  const togglePause = useCallback(() => setIsPaused((paused) => !paused), []);

  return {
    elapsedSeconds,
    formattedTime: formatElapsedTime(elapsedSeconds),
    totalSeconds,
    formattedTotalTime: formatElapsedTime(totalSeconds),
    isPaused,
    togglePause,
  };
}
