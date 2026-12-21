// 스터디룸 상단 바: 방 제목/참여 인원 + 전체화면·화면 공유·나가기 버튼

interface Props {
  roomTitle: string;
  participantCount: number;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onLeave: () => void;
}

export function RoomHeader({
  roomTitle,
  participantCount,
  isFullscreen,
  onToggleFullscreen,
  onLeave,
}: Props) {
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-gray-100 px-4 py-3 sm:px-6 sm:py-4 dark:border-gray-800">
      <div className="min-w-[8rem] flex-1">
        <h2 className="text-lg font-bold dark:text-gray-100">{roomTitle}</h2>
        <p className="text-sm text-gray-400">{participantCount}명 참여 중</p>
      </div>

      <div className="flex shrink-0 gap-2">
        <button
          onClick={onToggleFullscreen}
          className="hidden min-h-11 whitespace-nowrap rounded-full md:inline-block border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {isFullscreen ? '창 화면' : '전체 화면'}
        </button>
        <button
          onClick={() => console.log('화면 공유')}
          className="min-h-11 whitespace-nowrap rounded-full border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          화면 공유
        </button>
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
