// 학습 세션 오른쪽 웹캠 미리보기 — 왼쪽 가장자리 손잡이를 드래그(또는 ←/→ 키)해서 크기 조절
// 카메라 연결 자체는 useCameraDetection이 담당하고, 이 컴포넌트는 결과만 그려줌
// 처음에는 본문 폭의 65%로 크게 보여 주고, 한 번 조절하면 그 px 값을 씀
// md(768px) 미만에서는 타이머 위에 가로 전체로 보여 주고 크기 조절 손잡이는 숨김
// AI(ai-service CV 스트림)가 바운딩박스를 그린 프레임을 보내 주면 기본으로 그 화면을 보여 주고,
// 프레임이 안 오면(AI 미실행·연결 끊김) 원본 웹캠(<video>)으로 자동으로 돌아감

import { CSSProperties, KeyboardEvent, PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import { VideoRefCallback } from '@/hooks/useCameraDetection';

interface Props {
  videoRef: VideoRefCallback;
  isCameraOn: boolean;
  error: string | null;
  aiFrame?: string | null; // ai-service CV 스트림의 최신 프레임(바운딩박스 포함) — 있으면 기본으로 표시
}

const DEFAULT_WIDTH = '65%';
const MIN_WIDTH = 240;
const KEY_STEP = 40;
const TIMER_MIN_WIDTH = 320; // 오른쪽 타이머가 찌그러지지 않도록 남겨 둘 최소 폭

export function CameraMonitor({ videoRef, isCameraOn, error, aiFrame = null }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isRawView, setIsRawView] = useState(false); // 사용자가 "원본 카메라 보기"를 고른 경우만 true
  const showAi = !isRawView && !!aiFrame;
  const [width, setWidth] = useState<number | null>(null); // null = 기본(65%)
  const currentWidth = () => width ?? panelRef.current?.getBoundingClientRect().width ?? MIN_WIDTH;

  // 부모(세션 본문) 폭에서 타이머 자리를 뺀 만큼이 최대
  const maxWidth = () => {
    const parentWidth = panelRef.current?.parentElement?.getBoundingClientRect().width ?? window.innerWidth;
    return Math.max(MIN_WIDTH, parentWidth - TIMER_MIN_WIDTH);
  };
  const clamp = (value: number) => Math.min(Math.max(value, MIN_WIDTH), maxWidth());

  const handleResizeStart = (e: ReactPointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = currentWidth();

    // 손잡이가 왼쪽에 있으므로 왼쪽으로 끌수록 커짐
    const handlePointerMove = (moveEvent: PointerEvent) => setWidth(clamp(startWidth - (moveEvent.clientX - startX)));
    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') setWidth(clamp(currentWidth() + KEY_STEP));
    else if (e.key === 'ArrowRight') setWidth(clamp(currentWidth() - KEY_STEP));
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={panelRef}
      style={{ '--cam-w': width === null ? DEFAULT_WIDTH : `${width}px` } as CSSProperties}
      className="relative order-first w-full shrink-0 md:order-none md:w-[var(--cam-w)] md:max-w-[calc(100%-320px)]"
    >
      <div className="rounded-2xl bg-gray-100 p-2 dark:bg-gray-800">
        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-gray-300 dark:bg-gray-700">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`h-full w-full -scale-x-100 object-cover ${isCameraOn ? '' : 'hidden'}`}
          />
          {!isCameraOn && !showAi && (
            <span className="px-3 text-center text-xs text-gray-400">{error ?? '카메라 연결 중...'}</span>
          )}
          {/* 바운딩박스가 그려진 AI 프레임 — video는 언마운트하지 않고(재연결 버그 방지, 감지 헬퍼 캡처용) 그 위에 덮어서 보여 줌 */}
          {showAi && (
            // 거울 모드: 원본 웹캠(<video>)은 CSS(-scale-x-100)로 좌우 반전.
            // AI 프레임은 브라우저가 이미 좌우를 뒤집어 헬퍼로 보낸 화면(useDetector)에 박스를 그린 것이라 그대로 표시
            // → 두 화면 같은 거울 방향 + 박스 라벨 글씨는 정방향
            // eslint-disable-next-line @next/next/no-img-element -- base64 스트림 프레임이라 next/image 최적화 대상 아님
            <img src={aiFrame!} alt="AI 분석 화면 (바운딩박스)" className="absolute inset-0 h-full w-full object-cover" />
          )}
        </div>
        <div className="mt-1 flex items-center justify-center gap-2">
          <p className="text-xs text-gray-400">{showAi ? 'AI 분석 화면' : '카메라 피드'}</p>
          {aiFrame && (
            <button
              onClick={() => setIsRawView((v) => !v)}
              aria-pressed={isRawView}
              className="min-h-8 rounded-full border border-gray-300 px-2.5 text-xs text-gray-500 hover:bg-gray-200 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              {isRawView ? 'AI 분석 화면 보기' : '원본 카메라 보기'}
            </button>
          )}
        </div>
      </div>

      {/* 크기 조절 손잡이 — 패널 왼쪽 가장자리(타이머와의 경계) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="카메라 크기 조절"
        aria-valuenow={width === null ? undefined : Math.round(width)}
        aria-valuemin={MIN_WIDTH}
        tabIndex={0}
        onPointerDown={handleResizeStart}
        onKeyDown={handleKeyDown}
        className="group absolute -left-4 top-0 hidden h-full w-4 cursor-ew-resize touch-none items-center justify-center outline-none md:flex"
      >
        <span className="h-12 w-1.5 rounded-full bg-gray-300 group-hover:bg-emerald-400 group-focus-visible:bg-emerald-500 dark:bg-gray-600" />
      </div>
    </div>
  );
}
