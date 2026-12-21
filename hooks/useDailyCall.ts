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

// 직전 Daily 인스턴스의 정리(leave+destroy)가 끝나는 시점
let previousCall: Promise<unknown> = Promise.resolve();

export function useDailyCall({ roomUrl, token, enabled, videoTrack }: Options) {
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [screenShares, setScreenShares] = useState<ScreenShare[]>([]);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const callRef = useRef<DailyCall | null>(null);
  const lastErrorRef = useRef<string>('');
  // 카메라 트랙이 늦게 와도(권한 허용 직후) 재접속하지 않도록, 접속은 enabled가 켜질 때 한 번만 하고
  // 트랙은 id만 키로 삼음 (카메라 허용 → stream 세팅까지 짧은 간격에 한 번 더 재접속될 수 있음)
  const trackId = videoTrack?.id ?? null;

  useEffect(() => {
    if (!enabled || !roomUrl || !token) return;
    let cancelled = false;
    let call: DailyCall | null = null;

    const sync = () => {
      if (cancelled || !call) return;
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

    // Daily는 인스턴스가 하나만 허용되고 destroy가 비동기라, 이전 접속이 완전히 끝나기 전에
    // 새로 만들면 "Duplicate DailyIframe instances" 예외로 페이지가 죽음 → 이전 정리가 끝난 뒤에 생성
    previousCall.then(() => {
      if (cancelled) return;
      call = DailyIframe.createCallObject({
        videoSource: videoTrack ?? false,
        subscribeToTracksAutomatically: true,
      });
      callRef.current = call;
      call
        .on('participant-joined', sync)
        .on('participant-updated', sync)
        .on('participant-left', sync)
        .on('local-screen-share-started', sync)
        .on('local-screen-share-stopped', sync)
        .on('nonfatal-error', (e) => {
          const t = e?.type;
          if (t === 'screen-share-error') alert(`화면 공유 실패: ${e?.errorMsg ?? '권한이 없거나 브라우저가 막았어요'}`);
          else console.warn('[daily] nonfatal-error', e);
        })
        .on('error', (e) => {
          lastErrorRef.current = `${e?.error?.type ?? ''} ${e?.errorMsg ?? ''}`.trim() || JSON.stringify(e);
          console.error('[daily] error', e);
        });
      lastErrorRef.current = '';
      // 실패해도 채팅/기존 화면은 그대로 동작 — 원인은 화면 공유를 눌렀을 때 알려줌
      call.join({ url: roomUrl, token }).catch((e) => {
        lastErrorRef.current = `join: ${e?.errorMsg ?? e?.message ?? JSON.stringify(e)}`;
        console.error('[daily] join failed', e);
      });
    });

    return () => {
      cancelled = true;
      setRemoteStreams({});
      setScreenShares([]);
      setIsScreenSharing(false);
      callRef.current = null;
      const c = call;
      if (c) {
        previousCall = c.leave().catch(() => {}).then(() => c.destroy()).catch(() => {});
      }
    };
    // videoTrack 객체 대신 id로 비교 — 같은 트랙이면 재접속하지 않음
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, roomUrl, token, trackId]);

  // 화면 공유 시작/중지 — 브라우저 선택 창에서 취소하면 조용히 무시
  const toggleScreenShare = useCallback(() => {
    const call = callRef.current;
    if (!call) {
      alert('화상 통화에 아직 연결되지 않았어요. 카메라 허용 후 잠시 뒤 다시 시도해 주세요.');
      return;
    }
    const state = call.meetingState();
    if (state !== 'joined-meeting') {
      alert(`화상 통화 연결 상태: ${state}\n원인: ${lastErrorRef.current || '알 수 없음'}`);
      return;
    }
    if (call.participants().local?.screen) {
      call.stopScreenShare();
      return;
    }
    // 화면 선택 창에서 취소하면 'local-screen-share-canceled' 이벤트로 오고, 그 외 실패는 error 이벤트로 옴
    try {
      call.startScreenShare();
    } catch (e) {
      alert(`화면 공유를 시작하지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  return { remoteStreams, screenShares, isScreenSharing, toggleScreenShare };
}
