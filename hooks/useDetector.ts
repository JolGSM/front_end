// 학습 세션 중 웹캠 프레임을 감지 헬퍼로 보내 졸음·딴짓을 감지하는 훅
// - 헬퍼가 꺼져 있으면 아무것도 하지 않음(available=false) — 세션은 감지 없이 그대로 진행
// - 프레임은 직전 응답을 받은 뒤 다음 걸 보냄(밀림 방지), 최대 초당 4장
// - 감지 이벤트의 백엔드 전송은 헬퍼가 사용자 토큰으로 직접 하고, 토큰은 1분마다 갱신해서 넘김

'use client';
import { RefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  DetectorStatus,
  isDetectorAvailable,
  sendDetectorFrame,
  startDetector,
  stopDetector,
  updateDetectorToken,
} from '@/lib/api/detector';
import { fetchSession } from '@/lib/api/sessions';
import { getAccessToken } from '@/lib/auth/token-storage';

const FRAME_INTERVAL_MS = 250;
const TOKEN_REFRESH_MS = 60_000;
const FRAME_WIDTH = 640;

interface Options {
  videoElementRef: RefObject<HTMLVideoElement | null>;
  sessionId: string | null;
  enabled: boolean; // 세션 진행 중이고 일시정지가 아닐 때 true
}

export function useDetector({ videoElementRef, sessionId, enabled }: Options) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [status, setStatus] = useState<DetectorStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const runningRef = useRef(false);

  useEffect(() => {
    isDetectorAvailable().then(setAvailable);
  }, []);

  useEffect(() => {
    if (!available || !enabled || !sessionId) return;
    const token = getAccessToken();
    if (!token) return;

    let cancelled = false;
    const canvas = document.createElement('canvas');

    const captureFrame = (): Promise<Blob | null> => {
      const video = videoElementRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return Promise.resolve(null);
      canvas.width = FRAME_WIDTH;
      canvas.height = Math.round((video.videoHeight / video.videoWidth) * FRAME_WIDTH);
      canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
      return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.7));
    };

    const loop = async () => {
      while (!cancelled) {
        const started = performance.now();
        try {
          const jpeg = await captureFrame();
          if (jpeg) {
            const next = await sendDetectorFrame(jpeg);
            if (!cancelled) {
              setStatus(next);
              setError(next.lastError);
            }
          }
        } catch (err) {
          if (!cancelled) setError(err instanceof Error ? err.message : '감지 헬퍼 연결 실패');
        }
        const wait = FRAME_INTERVAL_MS - (performance.now() - started);
        if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      }
    };

    // 액세스 토큰(30분 만료)이 세션 도중 끊기지 않도록: 백엔드를 한 번 호출해 필요하면 재발급시킨 뒤 새 토큰을 헬퍼에 전달
    const tokenTimer = setInterval(async () => {
      await fetchSession(sessionId).catch(() => {});
      const fresh = getAccessToken();
      if (fresh) await updateDetectorToken(fresh).catch(() => {});
    }, TOKEN_REFRESH_MS);

    startDetector(sessionId, token)
      .then((initial) => {
        if (cancelled) return;
        runningRef.current = true;
        setStatus(initial);
        setError(null);
        void loop();
      })
      .catch((err) => setError(err instanceof Error ? err.message : '감지를 시작하지 못했습니다'));

    return () => {
      cancelled = true;
      clearInterval(tokenTimer);
      // 일시정지/화면 이탈: 진행 중 이벤트 확정 + 전송 (세션 종료 시엔 finish()가 먼저 불려 이미 멈춘 상태)
      if (runningRef.current) {
        runningRef.current = false;
        stopDetector().catch(() => {});
      }
    };
  }, [available, enabled, sessionId, videoElementRef]);

  // 세션 종료 직전에 호출 — 마지막 이벤트까지 백엔드에 저장된 뒤에 세션을 끝내야 요약 화면 통계에 반영됨
  const finish = useCallback(async () => {
    if (!runningRef.current) return;
    runningRef.current = false;
    const last = await stopDetector().catch(() => null);
    if (last) setStatus(last);
  }, []);

  return { available, status, error, finish };
}
