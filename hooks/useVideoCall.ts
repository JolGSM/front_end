// LiveKit 화상 통화 접속 훅 — 다른 참가자의 영상/음성을 MediaStream으로 돌려줌 (key = 참가자 user_id)
// 백엔드 join 응답의 room_url(LiveKit 서버 wss 주소) + join_token(identity = user_id)으로 접속.
// 둘 중 하나라도 없으면 아무것도 안 함(기존 아바타 화면 유지)
// 내 영상은 useCameraDetection의 카메라 트랙을 그대로 퍼블리시해서 카메라를 두 번 열지 않음
// 마이크는 자동으로 켜지 않음 — 사용자가 "마이크 켜기"를 눌러야 권한을 묻고 송출(입장하자마자 소리가 새는 것 방지)
// 같은 계정으로 다른 탭에서 같은 방에 들어오면 LiveKit이 이 탭을 끊음(DUPLICATE_IDENTITY) → disconnectReason으로 알려 줌

'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DisconnectReason, LocalVideoTrack, Room, RoomEvent, Track } from 'livekit-client';

interface Options {
  roomUrl: string | null;
  token: string | null;
  enabled: boolean;
  videoTrack: MediaStreamTrack | null;
}

// 화면 공유 한 건 — userId는 공유 중인 참가자, isSelf면 내 화면(미리보기라 소리는 재생하지 않음)
export type CallDisconnectReason = 'duplicate' | null;

export interface ScreenShare {
  userId: string;
  stream: MediaStream;
  isSelf: boolean;
}

export function useVideoCall({ roomUrl, token, enabled, videoTrack }: Options) {
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [screenShares, setScreenShares] = useState<ScreenShare[]>([]);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [disconnectReason, setDisconnectReason] = useState<CallDisconnectReason>(null);
  const roomRef = useRef<Room | null>(null);
  const lastErrorRef = useRef('');
  // 카메라 트랙이 늦게 와도 재접속하지 않도록 접속은 enabled가 켜질 때 한 번만 하고, 트랙은 id만 키로 삼음
  const trackId = videoTrack?.id ?? null;
  const videoTrackRef = useRef(videoTrack);
  useEffect(() => {
    videoTrackRef.current = videoTrack; // 접속 effect보다 먼저 실행돼야 하므로 바로 위에 둠
  });

  useEffect(() => {
    if (!enabled || !roomUrl || !token) return;
    let cancelled = false;
    const room = new Room();
    roomRef.current = room;
    lastErrorRef.current = '';

    const sync = () => {
      if (cancelled) return;
      const next: Record<string, MediaStream> = {};
      const shares: ScreenShare[] = [];
      for (const p of room.remoteParticipants.values()) {
        const tracks: MediaStreamTrack[] = [];
        const cam = p.getTrackPublication(Track.Source.Camera)?.track;
        const mic = p.getTrackPublication(Track.Source.Microphone)?.track;
        if (cam) tracks.push(cam.mediaStreamTrack);
        if (mic) tracks.push(mic.mediaStreamTrack);
        if (tracks.length) next[p.identity] = new MediaStream(tracks);

        const screen = p.getTrackPublication(Track.Source.ScreenShare)?.track;
        if (screen) {
          const st = [screen.mediaStreamTrack];
          const screenAudio = p.getTrackPublication(Track.Source.ScreenShareAudio)?.track;
          if (screenAudio) st.push(screenAudio.mediaStreamTrack);
          shares.push({ userId: p.identity, stream: new MediaStream(st), isSelf: false });
        }
      }
      // 내 화면 공유 미리보기
      const local = room.localParticipant;
      const mine = local.getTrackPublication(Track.Source.ScreenShare)?.track;
      if (mine) shares.push({ userId: local.identity, stream: new MediaStream([mine.mediaStreamTrack]), isSelf: true });
      setIsScreenSharing(!!mine);
      setIsMicOn(local.isMicrophoneEnabled);
      setRemoteStreams(next);
      setScreenShares(shares);
    };

    room
      .on(RoomEvent.ParticipantConnected, sync)
      .on(RoomEvent.ParticipantDisconnected, sync)
      .on(RoomEvent.TrackSubscribed, sync)
      .on(RoomEvent.TrackUnsubscribed, sync)
      .on(RoomEvent.TrackMuted, sync)
      .on(RoomEvent.TrackUnmuted, sync)
      .on(RoomEvent.LocalTrackPublished, sync)
      .on(RoomEvent.LocalTrackUnpublished, sync)
      .on(RoomEvent.Disconnected, (reason?: DisconnectReason) => {
        if (reason === DisconnectReason.DUPLICATE_IDENTITY && !cancelled) setDisconnectReason('duplicate');
        sync();
      });

    (async () => {
      try {
        await room.connect(roomUrl, token);
        if (cancelled) return;
        setDisconnectReason(null);
        // 내 카메라(이미 열린 트랙)만 퍼블리시 — 마이크는 사용자가 켤 때까지 송출하지 않음
        const cam = videoTrackRef.current;
        if (cam) await room.localParticipant.publishTrack(new LocalVideoTrack(cam, undefined, false), { source: Track.Source.Camera }).catch(() => {});
        sync();
      } catch (e) {
        lastErrorRef.current = e instanceof Error ? e.message : String(e);
        console.error('[livekit] connect failed', e);
      }
    })();

    return () => {
      cancelled = true;
      setRemoteStreams({});
      setScreenShares([]);
      setIsScreenSharing(false);
      setIsMicOn(false);
      roomRef.current = null;
      void room.disconnect();
    };
    // videoTrack 객체 대신 id로 비교 — 같은 트랙이면 재접속하지 않음
  }, [enabled, roomUrl, token, trackId]);

  // 화면 공유 시작/중지 — 브라우저 선택 창에서 취소하면 조용히 무시
  const toggleScreenShare = useCallback(async () => {
    const room = roomRef.current;
    if (!room) {
      alert('화상 통화에 아직 연결되지 않았어요. 카메라 허용 후 잠시 뒤 다시 시도해 주세요.');
      return;
    }
    if (room.state !== 'connected') {
      alert(`화상 통화 연결 상태: ${room.state}\n원인: ${lastErrorRef.current || '아직 연결 중이에요'}`);
      return;
    }
    try {
      await room.localParticipant.setScreenShareEnabled(!room.localParticipant.isScreenShareEnabled, { audio: true });
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      if (name === 'NotAllowedError' || name === 'AbortError') return; // 사용자가 선택 창을 닫음
      alert(`화면 공유를 시작하지 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  // 마이크 켜기/끄기 — 처음 켤 때 브라우저가 마이크 권한을 물음
  const toggleMic = useCallback(async () => {
    const room = roomRef.current;
    if (!room || room.state !== 'connected') {
      alert('화상 통화에 아직 연결되지 않았어요. 잠시 뒤 다시 시도해 주세요.');
      return;
    }
    const next = !room.localParticipant.isMicrophoneEnabled;
    try {
      await room.localParticipant.setMicrophoneEnabled(next);
      setIsMicOn(next);
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      if (name === 'NotAllowedError') {
        alert('마이크 권한이 거부되어 있어요. 브라우저 주소창의 자물쇠 아이콘에서 마이크를 허용해 주세요.');
        return;
      }
      alert(`마이크를 ${next ? '켜지' : '끄지'} 못했어요: ${e instanceof Error ? e.message : String(e)}`);
    }
  }, []);

  return { remoteStreams, screenShares, isScreenSharing, toggleScreenShare, isMicOn, toggleMic, disconnectReason };
}
