// 학습 세션 CV 스트림 구독 훅 — ai-service의 WebSocket /ws/cv/sessions/{session_id}/stream?token=
// 서버 → 브라우저 단방향: { frame: 바운딩박스가 그려진 base64 JPEG, status: "normal|drowsy|distraction", perclos: 0~1 }
// - gateway(HTTP 전용)를 거치지 않고 ai-service(:8010)에 직접 연결
// - 토큰은 httpOnly 쿠키라 JS가 못 읽으므로 /api/auth/ws-token으로 받아 쿼리에 붙임
// - 4001(토큰 없음/만료)이면 토큰을 새로 받아 재연결, 그 밖의 끊김은 점점 늘어나는 간격으로 재연결
// - 프레임은 화면에 보여 줄 최신 1장만 메모리에 둠(저장하지 않음)
// - 연결은 살아 있어도 3초간 새 프레임이 없으면(AI 프로그램 중지 등) frame을 비워 원본 웹캠으로 돌아가게 함

'use client';
import { useEffect, useState } from 'react';
import { getRealtimeToken } from '@/lib/api/auth';

const AUTH_FAILED = 4001;
const MAX_RETRIES = 5;
const RETRY_BASE_MS = 2000;
const FRAME_STALE_MS = 3000;

export interface CvStreamState {
  connected: boolean;
  frame: string | null; // <img src>에 바로 넣을 수 있는 값 (data URL 또는 http URL)
  status: string | null;
  perclos: number | null;
  error: string | null;
}

const INITIAL: CvStreamState = { connected: false, frame: null, status: null, perclos: null, error: null };

// NEXT_PUBLIC_CV_WS_URL(예: ws://localhost:8010)이 없으면 같은 사이트의 /ws/cv/* 로 연결
// (배포 서버는 Caddy가 /ws/cv/* 를 ai-service:8010 으로 넘겨 줘야 함 — docs/backend-ai-issues.md)
export function getCvStreamUrl(sessionId: string, token: string): string | null {
  let base = process.env.NEXT_PUBLIC_CV_WS_URL;
  if (!base) {
    if (typeof window === 'undefined' || !window.location?.host) return null;
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    base = `${protocol}://${window.location.host}`;
  }
  return `${base.replace(/\/$/, '')}/ws/cv/sessions/${encodeURIComponent(sessionId)}/stream?token=${encodeURIComponent(token)}`;
}

// frame이 순수 base64면 data URL로 감쌈 (JPEG 가정 — PNG 시그니처면 PNG)
function toImageSrc(frame: unknown): string | null {
  if (typeof frame !== 'string' || !frame) return null;
  if (/^(data:|https?:|blob:)/.test(frame)) return frame;
  return `data:image/${frame.startsWith('iVBOR') ? 'png' : 'jpeg'};base64,${frame}`;
}

export function useCvStream({ sessionId, enabled }: { sessionId: string | null; enabled: boolean }) {
  const [state, setState] = useState<CvStreamState>(INITIAL);
  const active = enabled && !!sessionId;

  useEffect(() => {
    if (!active || !sessionId) return;
    let cancelled = false;
    let socket: WebSocket | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let retries = 0;
    let lastFrameAt = 0;

    // 프레임이 끊기면 마지막 장면이 멈춘 채로 남지 않도록 비움
    const staleTimer = setInterval(() => {
      if (lastFrameAt && Date.now() - lastFrameAt > FRAME_STALE_MS) {
        lastFrameAt = 0;
        setState((s) => ({ ...s, frame: null }));
      }
    }, 1000);

    const scheduleRetry = (message: string) => {
      if (cancelled) return;
      if (retries >= MAX_RETRIES) {
        setState((s) => ({ ...s, connected: false, error: message }));
        return;
      }
      const delay = RETRY_BASE_MS * 2 ** retries;
      retries += 1;
      retryTimer = setTimeout(connect, delay);
    };

    async function connect() {
      const token = await getRealtimeToken();
      if (cancelled) return;
      const url = token ? getCvStreamUrl(sessionId!, token) : null;
      if (!url) {
        scheduleRetry('로그인이 만료되어 AI 분석 스트림에 연결하지 못했습니다');
        return;
      }

      socket = new WebSocket(url);
      socket.onopen = () => {
        retries = 0;
        setState((s) => ({ ...s, connected: true, error: null }));
      };
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (toImageSrc(data.frame)) lastFrameAt = Date.now();
          setState((s) => ({
            ...s,
            frame: toImageSrc(data.frame) ?? s.frame,
            status: typeof data.status === 'string' ? data.status : s.status,
            perclos: typeof data.perclos === 'number' ? data.perclos : s.perclos,
          }));
        } catch {
          // 형식이 다른 메시지는 무시
        }
      };
      socket.onclose = (event) => {
        socket = null;
        if (cancelled) return;
        lastFrameAt = 0;
        setState((s) => ({ ...s, connected: false, frame: null }));
        // 4001: 토큰 만료 → connect()가 토큰을 새로 받아 재연결
        scheduleRetry(
          event.code === AUTH_FAILED
            ? '인증이 만료되어 AI 분석 스트림에 연결하지 못했습니다'
            : 'AI 분석 스트림에 연결할 수 없습니다'
        );
      };
    }

    void connect();

    return () => {
      cancelled = true;
      clearInterval(staleTimer);
      if (retryTimer) clearTimeout(retryTimer);
      socket?.close();
      setState(INITIAL);
    };
  }, [active, sessionId]);

  return state;
}

// status 값은 detection-ai(ai_dp) 팀 확정 전 — 아는 값만 한글로, 모르는 값은 그대로 보여 줌
export function cvStatusLabel(status: string | null): string | null {
  switch (status) {
    case null:
      return null;
    case 'drowsy':
      return '😴 졸음이 감지되고 있어요';
    case 'distraction':
    case 'distracted':
      return '📱 집중이 흐트러졌어요';
    case 'normal':
    case 'focus':
    case 'focused':
    case 'ok':
      return '🙂 집중하고 있어요';
    case 'no_face':
    case 'absent':
    case 'away':
      return '👀 얼굴이 보이지 않아요';
    default:
      return `AI 상태: ${status}`;
  }
}
