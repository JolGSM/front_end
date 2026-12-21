// 참가자 카메라 그리드
// 인원이 늘어날수록 열 개수를 늘려서 타일이 자동으로 작아지고 더 많은 인원을 담을 수 있게 함

import { Participant } from '@/types/room';
import { VideoRefCallback } from '@/hooks/useCameraDetection';
import { ParticipantTile } from './ParticipantTile';

interface Props {
  participants: Participant[];
  selfVideoRef: VideoRefCallback;
  isCameraOn: boolean;
  remoteStreams?: Record<string, MediaStream>;
}

// 참가자 수에 따른 열 개수 (갤러리 뷰 방식: 1, 2x2, 3x3, 4x4, 5x5 ...)
function getColumnCount(count: number): number {
  if (count <= 1) return 1;
  if (count <= 4) return 2;
  if (count <= 9) return 3;
  if (count <= 16) return 4;
  return 5;
}

export function ParticipantGrid({ participants, selfVideoRef, isCameraOn, remoteStreams }: Props) {
  const columns = getColumnCount(participants.length);

  return (
    <div
      className="grid flex-1 auto-rows-fr gap-3 p-3 sm:gap-4 sm:p-6"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {participants.map((participant) => (
        <ParticipantTile
          key={participant.id}
          participant={participant}
          videoRef={participant.isSelf ? selfVideoRef : undefined}
          isCameraOn={participant.isSelf ? isCameraOn : undefined}
          remoteStream={remoteStreams?.[participant.id]}
        />
      ))}
    </div>
  );
}
