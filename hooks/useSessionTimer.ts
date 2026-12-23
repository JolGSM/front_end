// 학습 세션 화면의 타이머
// 백엔드 없이 프론트에서 1초마다 증가시키는 로컬 타이머
// - elapsedSeconds(실제 공부 시간): 일시정지 중엔 멈춤
// - totalSeconds(총 세션 시간): 일시정지와 무관하게 세션 시작부터 계속 흐름
// running이 true가 된 뒤(= "세션 시작"을 누른 뒤)부터만 셈 — 준비 화면에 머문 시간은 포함하지 않음
// startFrom(초): 이어서 진행하는 기존 세션의 공부 시간으로 타이머를 맞춤

'use client';
import { useCallback, useEffect, useState } from 'react';
import { formatElapsedTime } from '@/lib/utils/date';

export function useSessionTimer(running = true) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!running) return;
    const totalTimer = setInterval(() => {
      setTotalSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => clearInterval(totalTimer);
  }, [running]);

  useEffect(() => {
    if (!running || isPaused) return;

    const activeTimer = setInterval(() => {
      setElapsedSeconds((seconds) => seconds + 1);
    }, 1000);

    return () => clearInterval(activeTimer);
  }, [running, isPaused]);

  const togglePause = useCallback(() => setIsPaused((paused) => !paused), []);
  const startFrom = useCallback((seconds: number) => {
    const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
    setElapsedSeconds(safe);
    setTotalSeconds(safe);
  }, []);

  return {
    elapsedSeconds,
    formattedTime: formatElapsedTime(elapsedSeconds),
    totalSeconds,
    formattedTotalTime: formatElapsedTime(totalSeconds),
    isPaused,
    togglePause,
    startFrom,
  };
}
