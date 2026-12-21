// 현재 시각을 주기적으로 갱신 — 화면을 켜 둔 동안 시간이 지나면 일정 상태(예정→진행중→종료)가 자동으로 바뀌게 함

'use client';
import { useEffect, useState } from 'react';

export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
