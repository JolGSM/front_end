// 스터디룸 상단 바: 방 제목/참여 인원 + 마이크·전체화면·화면 공유·방 삭제(방장)·나가기 버튼
// 세로 모바일에서는 버튼 줄이 화면 폭을 다 쓰고 넘치면 다음 줄로 넘어감 (방장은 버튼 4개라 "나가기"가 잘리던 문제)

interface Props {
  roomTitle: string;
  participantCount: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isScreenSharing: boolean;
  onToggleScreenShare: () => void;
  isMicOn: boolean;
  onToggleMic: () => void;
  onLeave: () => void;
  onDelete?: () => void; // 방장일 때만 — 있으면 "방 삭제" 버튼 표시
  isDeleting?: boolean;
}

export function RoomHeader({
  roomTitle,
  participantCount,
  isFullscreen,
  onToggleFullscreen,
  isScreenSharing,
  onToggleScreenShare,
  isMicOn,
  onToggleMic,
  onLeave,
  onDelete,
  isDeleting = false,
}: Props) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-4 py-3 sm:px-6 sm:py-4 dark:border-gray-800">
      <div className="min-w-[8rem] flex-1">
        <h2 className="break-words text-lg font-bold dark:text-gray-100 [overflow-wrap:anywhere]">{roomTitle}</h2>
        <p className="text-sm text-gray-400">{participantCount}명 참여 중</p>
      </div>

      <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:shrink-0">
        <button
          onClick={onToggleMic}
          aria-pressed={isMicOn}
          className={`min-h-11 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium ${
            isMicOn
              ? 'border-emerald-500 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400'
              : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
        >
          {isMicOn ? '🎙️ 마이크 끄기' : '🔇 마이크 켜기'}
        </button>
        <button
          onClick={onToggleFullscreen}
          className="hidden min-h-11 whitespace-nowrap rounded-full md:inline-block border border-gray-300 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {isFullscreen ? '창 화면' : '전체 화면'}
        </button>
        <button
          onClick={onToggleScreenShare}
          className={`min-h-11 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium ${
            isScreenSharing
              ? 'border-blue-500 bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-500/10 dark:text-blue-400'
              : 'border-gray-300 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
          }`}
        >
          {isScreenSharing ? '공유 중지' : '화면 공유'}
        </button>
        {onDelete && (
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="min-h-11 whitespace-nowrap rounded-full border border-red-200 px-4 py-1.5 text-sm font-medium text-red-500 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-500/10"
          >
            {isDeleting ? '삭제 중...' : '방 삭제'}
          </button>
        )}
        <button
          onClick={onLeave}
          className="min-h-11 whitespace-nowrap rounded-full bg-red-50 px-4 py-1.5 text-sm font-medium text-red-500 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
        >
          나가기
        </button>
      </div>
    </header>
  );
}
