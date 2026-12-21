// 참가자 한 명의 카메라 타일
// 본인(isSelf)만 실제 webcam 영상을 보여주고, 다른 참가자는 아직 화상 연동 전이라 자리표시자만 보여줌
// ⚠️ 다른 참가자의 실시간 영상은 WebRTC/화상 API(room-service의 video_client.py) 연동이 필요한 백엔드 작업 영역

import { Participant } from '@/types/room';
import { useEffect, useRef } from 'react';
import { VideoRefCallback } from '@/hooks/useCameraDetection';

interface Props {
  participant: Participant;
  videoRef?: VideoRefCallback;
  isCameraOn?: boolean;
  remoteStream?: MediaStream; // 다른 참가자의 영상+음성 (LiveKit)
}

export function ParticipantTile({ participant, videoRef, isCameraOn, remoteStream }: Props) {
  const remoteRef = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (remoteRef.current) remoteRef.current.srcObject = remoteStream ?? null;
  }, [remoteStream]);
  const hasRemoteVideo = !participant.isSelf && !!remoteStream?.getVideoTracks().length;
  const isSelfCameraOn = participant.isSelf && isCameraOn;

  return (
    <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-gray-100 dark:bg-gray-800">
      {/* isCameraOn이 false일 때도 video를 언마운트하지 않음 — 언마운트하면 videoRef가 새 엘리먼트로 바뀌면서
          getUserMedia 스트림의 srcObject 연결이 끊겨 카메라가 켜져도 화면에 안 나오는 버그가 생김 */}
      {participant.isSelf && videoRef && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`h-full w-full -scale-x-100 object-cover ${isSelfCameraOn ? '' : 'hidden'}`}
        />
      )}

      {/* 음성도 이 엘리먼트로 재생됨 — 영상이 없어도(카메라 끔) 마운트 유지 */}
      {!participant.isSelf && (
        <video
          ref={remoteRef}
          autoPlay
          playsInline
          className={`h-full w-full object-cover ${hasRemoteVideo ? '' : 'hidden'}`}
        />
      )}

      {!isSelfCameraOn && !hasRemoteVideo && (
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 text-gray-500 dark:bg-gray-600 dark:text-gray-300">
          {participant.nickname ? participant.nickname.slice(0, 1) : '?'}
        </div>
      )}

      <span className="absolute bottom-2 left-2 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">
        {participant.isSelf
          ? participant.nickname
            ? `나 (${participant.nickname})`
            : '나'
          : participant.nickname}
      </span>
    </div>
  );
}
