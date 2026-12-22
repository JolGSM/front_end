// 학습 세션 동안 웹 차단 에이전트로 사이트를 차단하는 훅
// - 에이전트가 켜져 있으면 enabled(세션 진행 중, 일시정지 아님)인 동안 차단하고, 꺼지면(일시정지/종료/화면 이탈) 해제
// - 에이전트가 없으면 아무것도 안 함 (세션은 차단 없이 진행)
// - 액세스 토큰(30분 만료)은 에이전트가 규칙을 주기적으로 갱신할 때 쓰므로, 세션 중 토큰을 새로 받아 /start 를 다시 부르지는 않음

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getRealtimeToken } from '@/lib/api/auth';
import { BlockAgentStatus, getBlockAgentStatus, startBlocking, stopBlocking } from '@/lib/api/blockAgent';

export function useBlockAgent({ enabled }: { enabled: boolean }) {
  const [available, setAvailable] = useState<boolean | null>(null); // null = 확인 중
  const [status, setStatus] = useState<BlockAgentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const blockingRef = useRef(false);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    getBlockAgentStatus().then((s) => {
      setAvailable(s !== null);
      setStatus(s);
    });
  }, []);

  useEffect(() => {
    if (!available || !enabled) return;
    let cancelled = false;

    getRealtimeToken()
      .then((token) => {
        if (!token) throw new Error('로그인이 필요합니다');
        tokenRef.current = token;
        return startBlocking(token);
      })
      .then((s) => {
        if (cancelled) {
          // 시작 응답이 오기 전에 정리됐다면 바로 해제
          if (tokenRef.current) void stopBlocking(tokenRef.current).catch(() => {});
          return;
        }
        blockingRef.current = true;
        setStatus(s);
        setError(null);
      })
      .catch((err) => {
        // '이미 차단 중입니다' 는 정상 (같은 세션을 다시 연 경우)
        if (!cancelled) setError(err instanceof Error ? err.message : '웹 차단을 시작하지 못했습니다');
      });

    return () => {
      cancelled = true;
      if (blockingRef.current && tokenRef.current) {
        blockingRef.current = false;
        stopBlocking(tokenRef.current).catch(() => {});
      }
    };
  }, [available, enabled]);

  // 세션 종료 직전에 호출 — 차단을 확실히 풀고 나서 화면을 넘어가려고
  const release = useCallback(async () => {
    if (!blockingRef.current || !tokenRef.current) return;
    blockingRef.current = false;
    await stopBlocking(tokenRef.current).catch(() => {});
  }, []);

  return { available, status, error, release };
}
