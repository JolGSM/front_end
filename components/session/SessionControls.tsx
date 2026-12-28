// 세션 화면 상단 바: 제목/목표 시간 + 카메라 연결 상태 + 세션 종료 버튼

import { Logo } from '@/components/common/Logo';

interface Props {
  title: string;
  targetDuration: string;
  isCameraOn: boolean;
  onEndSession: () => void;
  isEnding?: boolean;
}

export function SessionControls({ title, targetDuration, isCameraOn, onEndSession, isEnding }: Props) {
  return (
    <header className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <Logo />
        <span className="min-w-0 truncate text-sm font-medium text-gray-700 dark:text-gray-200" title={title}>{title}</span>
        {targetDuration && (
          <span className="shrink-0 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs text-emerald-600 dark:border-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400">
            목표 {targetDuration}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {/* 세로 모바일에서는 글자를 숨기고 점만 — 버튼이 두 줄로 꺾이지 않게 (화면 읽기 프로그램에는 글자 그대로) */}
        <span className="flex items-center gap-1.5 whitespace-nowrap text-sm text-gray-500" title={isCameraOn ? '얼굴 감지됨' : '카메라 연결 안됨'}>
          <span className={`h-2 w-2 rounded-full ${isCameraOn ? 'bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'}`} />
          <span className="sr-only sm:not-sr-only">{isCameraOn ? '얼굴 감지됨' : '카메라 연결 안됨'}</span>
        </span>
        <button
          onClick={onEndSession}
          disabled={isEnding}
          className="min-h-11 whitespace-nowrap rounded-full bg-red-50 px-4 py-1.5 text-sm font-medium text-red-500 hover:bg-red-100 disabled:opacity-50 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20"
        >
          {isEnding ? '종료 중...' : '세션 종료'}
        </button>
      </div>
    </header>
  );
}
