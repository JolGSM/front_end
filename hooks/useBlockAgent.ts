// 학습 세션 동안 사이트를 차단하는 훅
// 차단 수단은 두 가지이고, 확장 프로그램이 설치돼 있으면 그쪽을 먼저 쓴다.
//  - Chrome 확장(block-extension/): 페이지가 직접 목록을 건넴. 즉시 반영/해제, 열려 있는 탭도 차단
//  - PC 에이전트(JolGSM-vpn-agent): 토큰을 건네면 에이전트가 목록을 받아 DNS 로 차단
// - 둘 다 없으면 아무것도 안 함 (세션은 차단 없이 진행)
// - enabled(세션 진행 중, 일시정지 아님)인 동안 차단하고, 꺼지면(일시정지/종료/화면 이탈) 해제
// - 60초마다 다시 시작 신호를 보내 규칙을 새로 받고, 신호가 3분간 끊기면 수단 쪽에서 스스로 차단을 푼다
//   (탭을 닫거나 브라우저가 죽어서 해제 요청이 안 가도 차단이 영구히 남지 않게)

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getRealtimeToken } from '@/lib/api/auth';
import { fetchBlockRules } from '@/lib/api/blockRules';
import {
  BLOCK_HEARTBEAT_MS,
  BlockAgentStatus,
  getBlockAgentStatus,
  startBlocking,
  stopBlocking,
} from '@/lib/api/blockAgent';
import {
  getExtensionBlockedCount,
  isBlockExtensionInstalled,
  startExtensionBlocking,
  stopExtensionBlocking,
} from '@/lib/api/blockExtension';

type Provider = 'extension' | 'agent';

export function useBlockAgent({ enabled, sessionId = null }: { enabled: boolean; sessionId?: string | null }) {
  const [available, setAvailable] = useState<boolean | null>(null); // null = 확인 중
  const [status, setStatus] = useState<BlockAgentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const providerRef = useRef<Provider | null>(null);
  const blockingRef = useRef(false);
  const tokenRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(sessionId);
  const [blockedCount, setBlockedCount] = useState(0);

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (await isBlockExtensionInstalled()) {
        providerRef.current = 'extension';
        if (alive) setAvailable(true);
        return;
      }
      const s = await getBlockAgentStatus();
      providerRef.current = s ? 'agent' : null;
      if (alive) {
        setAvailable(s !== null);
        setStatus(s);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 차단 시작/신호: 활성 규칙을 새로 받아 건넨다
  const begin = useCallback(async (): Promise<BlockAgentStatus> => {
    if (providerRef.current === 'extension') {
      const rules = (await fetchBlockRules()).filter((r) => r.isActive).map((r) => r.urlPattern);
      // 차단 화면이 뜰 때 확장이 딴짓 이벤트를 보낼 수 있게 세션과 (갱신된) 토큰을 같이 건넨다
      const token = await getRealtimeToken().catch(() => null);
      await startExtensionBlocking(rules, { sessionId: sessionIdRef.current, token });
      return { blocking: true, ruleCount: rules.length };
    }
    const token = await getRealtimeToken();
    if (!token) throw new Error('로그인이 필요합니다');
    tokenRef.current = token;
    return startBlocking(token);
  }, []);

  // 세션 ID는 차단이 시작된 뒤에 생길 수 있다 — 생기는 즉시 확장에 알려, 그 전에 들어온 차단도 서버로 보내게 한다
  useEffect(() => {
    if (!sessionId || !blockingRef.current || providerRef.current !== 'extension') return;
    void begin().catch(() => {});
  }, [sessionId, begin]);

  const end = useCallback(async () => {
    if (providerRef.current === 'extension') {
      await stopExtensionBlocking();
    } else if (tokenRef.current) {
      await stopBlocking(tokenRef.current);
    }
  }, []);

  useEffect(() => {
    if (!available || !enabled) return;
    let cancelled = false;

    begin()
      .then((s) => {
        if (cancelled) {
          // 시작 응답이 오기 전에 정리됐다면 바로 해제
          void end().catch(() => {});
          return;
        }
        blockingRef.current = true;
        setStatus(s);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '웹 차단을 시작하지 못했습니다');
      });

    const heartbeat = setInterval(() => {
      if (!blockingRef.current) return;
      void begin().then(setStatus).catch(() => {});
    }, BLOCK_HEARTBEAT_MS);

    // 차단된 사이트에 들어가려 한 횟수를 화면 카운터(딴짓)에 반영
    const countTimer = setInterval(() => {
      if (!blockingRef.current || providerRef.current !== 'extension') return;
      void getExtensionBlockedCount().then(setBlockedCount).catch(() => {});
    }, 2000);

    // 탭을 닫거나 다른 주소로 이동할 때도 해제 (효과 정리 함수가 안 불리는 경우 대비)
    const release = () => {
      if (blockingRef.current) {
        blockingRef.current = false;
        void end().catch(() => {});
      }
    };
    window.addEventListener('pagehide', release);

    return () => {
      cancelled = true;
      clearInterval(heartbeat);
      clearInterval(countTimer);
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [available, enabled, begin, end]);

  // 세션 종료 직전에 호출 — 차단을 확실히 풀고 나서 화면을 넘어가려고
  const release = useCallback(async () => {
    if (!blockingRef.current) return;
    blockingRef.current = false;
    await end().catch(() => {});
  }, [end]);

  return { available, status, error, release, blockedCount };
}
