// Daily.co 화상 통화 접속 훅 — 다른 참가자의 영상/음성을 MediaStream으로 돌려줌 (key = 참가자 user_id)
// 백엔드 join 응답의 room_url + join_token(user_id 포함)으로 접속. 둘 중 하나라도 없으면 아무것도 안 함(기존 아바타 화면 유지)
// 내 영상은 useCameraDetection의 카메라 트랙을 그대로 넘겨서 카메라를 두 번 열지 않음

'use client';
import { useEffect, useState } from 'react';
import DailyIframe from '@daily-co/daily-js';

interface Options {
  roomUrl: string | null;
  token: string | null;
  enabled: boolean;
  videoTrack: MediaStreamTrack | null;
}

export function useDailyCall({ roomUrl, token, enabled, videoTrack }: Options) {
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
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

    const sync = () => {
      if (cancelled) return;
      const next: Record<string, MediaStream> = {};
      for (const p of Object.values(call.participants())) {
        if (p.local || !p.user_id) continue;
        const tracks: MediaStreamTrack[] = [];
        const v = p.tracks.video.persistentTrack;
        const a = p.tracks.audio.persistentTrack;
        if (v && p.tracks.video.state === 'playable') tracks.push(v);
        if (a && p.tracks.audio.state === 'playable') tracks.push(a);
        if (tracks.length) next[p.user_id] = new MediaStream(tracks);
      }
      setRemoteStreams(next);
    };

    call
      .on('participant-joined', sync)
      .on('participant-updated', sync)
      .on('participant-left', sync);
    call.join({ url: roomUrl, token }).catch(() => {}); // 실패해도 채팅/기존 화면은 그대로 동작

    return () => {
      cancelled = true;
      setRemoteStreams({});
      void call.leave().finally(() => call.destroy());
    };
    // videoTrack 객체 대신 id로 비교 — 같은 트랙이면 재접속하지 않음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, roomUrl, token, trackId]);

  return remoteStreams;
}
