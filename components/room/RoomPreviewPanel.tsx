// 스터디룸 로비 우측 미리보기 패널 — 선택한 룸 정보 + 입장하기
// 실제 카메라/채팅은 여기서 안 띄우고, "룸 입장하기"를 눌러야 실제 룸 화면(/study-room/[roomId])으로 이동

import { Avatar } from '@/components/common/Avatar';
import { useProfileImages } from '@/hooks/useProfileImages';
import { MAX_ROOM_PARTICIPANTS, RoomPreview } from '@/types/room';
import { RoomIconDisplay } from './RoomIconDisplay';

interface Props {
  preview: RoomPreview;
  onBack: () => void;
  onJoin: () => void;
  // 방장일 때만 넘김 — 있으면 "방 삭제" 버튼을 보여줌
  onDelete?: () => void;
  isDeleting?: boolean;
}

const STATUS_DOT_STYLE: Record<RoomPreview['status'], string> = {
  '진행 중': 'bg-emerald-400',
  '대기 중': 'bg-gray-300 dark:bg-gray-600',
};

export function RoomPreviewPanel({ preview, onBack, onJoin, onDelete, isDeleting = false }: Props) {
  const isFull = preview.participantCount >= MAX_ROOM_PARTICIPANTS;
  const images = useProfileImages(preview.previewParticipants.map((p) => p.id));

  return (
    <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-6 lg:p-8">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-[14rem] items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-2xl" aria-hidden>
              <RoomIconDisplay icon={preview.icon} />
            </span>
            <div className="min-w-[14rem]">
              <h1 className="break-words text-2xl font-bold [overflow-wrap:anywhere] dark:text-gray-100">{preview.name}</h1>
              {preview.description && <p className="mt-1 text-sm text-gray-400">{preview.description}</p>}
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT_STYLE[preview.status]}`} />
            {preview.status} · {preview.participantCount}명 참여
          </span>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {preview.previewParticipants.map((p) => (
            <div
              key={p.id}
              className={`flex flex-col items-center gap-2 rounded-2xl bg-gray-100 py-6 dark:bg-gray-800/60 ${
                p.id === 'self' ? 'ring-2 ring-emerald-400' : ''
              }`}
            >
              <Avatar name={p.nickname} imageUrl={images[p.id]} />
              <span className="text-sm text-gray-700 dark:text-gray-300">{p.nickname}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <InfoCard label="입장 방식" value={preview.entryMethod} />
          <InfoCard label="카메라" value={preview.cameraRequirement} />
          <InfoCard label="최대 인원" value={`${preview.maxParticipants}명`} />
        </div>

        <div className="mt-auto pt-8">
          {isFull && (
            <p className="mb-2 text-xs text-red-500">
              최대 인원({MAX_ROOM_PARTICIPANTS}명)이 가득 차 입장할 수 없습니다
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={onBack}
              className="flex-1 rounded-xl bg-gray-200 py-3 text-sm font-medium text-gray-600 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              뒤로
            </button>
            <button
              onClick={onJoin}
              disabled={isFull}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
            >
              🎤 룸 입장하기
            </button>
          </div>
          {onDelete && (
            <button
              onClick={onDelete}
              disabled={isDeleting}
              className="mt-2 min-h-11 w-full rounded-xl border border-red-200 text-sm font-medium text-red-500 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-500/10"
            >
              {isDeleting ? '삭제하는 중...' : '스터디룸 삭제'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-gray-100 p-4 dark:bg-gray-800/60">
      <p className="mb-1 text-xs text-gray-400">{label}</p>
      <p className="font-medium text-emerald-600 dark:text-emerald-400">{value}</p>
    </div>
  );
}
