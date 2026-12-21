// Daily.co 화상 통화 접속 훅 — 다른 참가자의 영상/음성을 MediaStream으로 돌려줌 (key = 참가자 user_id)
// 백엔드 join 응답의 room_url + join_token(user_id 포함)으로 접속. 둘 중 하나라도 없으면 아무것도 안 함(기존 아바타 화면 유지)
// 내 영상은 useCameraDetection의 카메라 트랙을 그대로 넘겨서 카메라를 두 번 열지 않음

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import DailyIframe, { DailyCall } from '@daily-co/daily-js';

interface Options {
  roomUrl: string | null;
  token: string | null;
  enabled: boolean;
  videoTrack: MediaStreamTrack | null;
}

// 화면 공유 한 건 — userId는 공유 중인 참가자, isSelf면 내 화면(미리보기라 소리는 재생하지 않음)
export interface ScreenShare {
  userId: string;
  stream: MediaStream;
  isSelf: boolean;
}

export function useDailyCall({ roomUrl, token, enabled, videoTrack }: Options) {
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [screenShares, setScreenShares] = useState<ScreenShare[]>([]);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const callRef = useRef<DailyCall | null>(null);
  // 카메라 트랙이 늦게 와도(권한 허용 직후) 재접속하지 않도록, 접속은 enabled가 켜질 때 한 번만 하고
  // 트랙은 id만 키로 삼음 (카메라 허용 → stream 세팅까지 짧은 간격에 한 번 더 재접속될 수 있음)
  const trackId = videoTrack?.id ?? null;

  useEffect(() => {
    if (!enabled || !roomUrl || !token) return;
    let cancelled = false;
    const call = DailyIframe.createCallObject({
      videoSource: videoTrack ?? false,
      subscribeToTracksAutomatically: true,
    });

    callRef.current = call;

    const sync = () => {
      if (cancelled) return;
      const next: Record<string, MediaStream> = {};
      const shares: ScreenShare[] = [];
      for (const p of Object.values(call.participants())) {
        // 화면 공유 트랙 (영상 + 시스템 소리) — 내 것도 미리보기로 모음
        const sv = p.tracks.screenVideo;
        if (sv?.persistentTrack && sv.state === 'playable') {
          const st: MediaStreamTrack[] = [sv.persistentTrack];
          const sa = p.tracks.screenAudio;
          if (!p.local && sa?.persistentTrack && sa.state === 'playable') st.push(sa.persistentTrack);
          shares.push({ userId: p.user_id ?? p.session_id, stream: new MediaStream(st), isSelf: p.local });
        }
        if (p.local) setIsScreenSharing(!!p.screen);
        if (p.local || !p.user_id) continue;
        const tracks: MediaStreamTrack[] = [];
        const v = p.tracks.video.persistentTrack;
        const a = p.tracks.audio.persistentTrack;
        if (v && p.tracks.video.state === 'playable') tracks.push(v);
        if (a && p.tracks.audio.state === 'playable') tracks.push(a);
        if (tracks.length) next[p.user_id] = new MediaStream(tracks);
      }
      setRemoteStreams(next);
      setScreenShares(shares);
    };

    call
      .on('participant-joined', sync)
      .on('participant-updated', sync)
      .on('participant-left', sync)
      .on('local-screen-share-started', sync)
      .on('local-screen-share-stopped', sync);
    call.join({ url: roomUrl, token }).catch(() => {}); // 실패해도 채팅/기존 화면은 그대로 동작

    return () => {
      cancelled = true;
      setRemoteStreams({});
      setScreenShares([]);
      setIsScreenSharing(false);
      callRef.current = null;
      void call.leave().finally(() => call.destroy());
    };
    // videoTrack 객체 대신 id로 비교 — 같은 트랙이면 재접속하지 않음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, roomUrl, token, trackId]);

  // 화면 공유 시작/중지 — 브라우저 선택 창에서 취소하면 조용히 무시
  const toggleScreenShare = useCallback(() => {
    const call = callRef.current;
    if (!call) return;
    if (call.participants().local?.screen) call.stopScreenShare();
    else call.startScreenShare();
  }, []);

  return { remoteStreams, screenShares, isScreenSharing, toggleScreenShare };
}
