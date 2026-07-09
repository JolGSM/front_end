// 화면에 떠 있는 웹캠 자기 미리보기 — 드래그로 위치 이동, 모서리로 크기 조절 가능
// 카메라 연결 자체는 useCameraDetection이 담당하고, 이 컴포넌트는 결과만 그려줌

import { PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import { VideoRefCallback } from '@/hooks/useCameraDetection';

interface Props {
  videoRef: VideoRefCallback;
  isCameraOn: boolean;
  error: string | null;
}

const DEFAULT_WIDTH = 208;
const MIN_WIDTH = 120;
const MAX_WIDTH = 400;
const EDGE_MARGIN = 16;

export function CameraMonitor({ videoRef, isCameraOn, error }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  const handleDragStart = (e: ReactPointerEvent) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();

    const offsetX = e.clientX - rect.left;
    const offsetY = e.clientY - rect.top;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const maxX = window.innerWidth - rect.width - EDGE_MARGIN;
      const maxY = window.innerHeight - rect.height - EDGE_MARGIN;
      const x = Math.min(Math.max(moveEvent.clientX - offsetX, EDGE_MARGIN), Math.max(maxX, EDGE_MARGIN));
      const y = Math.min(Math.max(moveEvent.clientY - offsetY, EDGE_MARGIN), Math.max(maxY, EDGE_MARGIN));
      setPosition({ x, y });
    };
    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleResizeStart = (e: ReactPointerEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startWidth = width;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const nextWidth = Math.min(Math.max(startWidth + (moveEvent.clientX - startX), MIN_WIDTH), MAX_WIDTH);
      setWidth(nextWidth);
    };
    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const boxStyle = position
    ? { left: position.x, top: position.y, width }
    : { right: 24, bottom: 24, width };

  return (
    <>
      {/* isCollapsed일 때도 video를 언마운트하지 않음 — 언마운트하면 videoRef가 새 엘리먼트로 바뀌면서
          srcObject가 다시 연결되지 않아 펼쳤을 때 화면이 안 나오는 버그가 생김. 그래서 unmount 대신 hidden으로 숨김 */}
      <div
        ref={boxRef}
        style={boxStyle}
        onPointerDown={handleDragStart}
        className={`fixed cursor-move touch-none select-none rounded-2xl bg-gray-50 p-2 dark:bg-gray-800 ${isCollapsed ? 'hidden' : ''}`}
      >
        <button
          onClick={() => setIsCollapsed(true)}
          onPointerDown={(e) => e.stopPropagation()}
          aria-label="카메라 피드 접기"
          className="absolute -right-2 -top-2 h-5 w-5 cursor-pointer rounded bg-gray-800 hover:bg-gray-700"
        />

        <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-gray-200 dark:bg-gray-700">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`h-full w-full -scale-x-100 object-cover ${isCameraOn ? '' : 'hidden'}`}
          />
          {!isCameraOn && (
            <span className="px-3 text-center text-xs text-gray-400">{error ?? '카메라 연결 중...'}</span>
          )}

          <div
            onPointerDown={handleResizeStart}
            className="absolute bottom-1 right-1 h-3 w-3 cursor-nwse-resize rounded-sm bg-white/80"
          />
        </div>
        <p className="mt-1 text-center text-xs text-gray-400">카메라 피드</p>
      </div>

      {isCollapsed && (
        <button
          onClick={() => setIsCollapsed(false)}
          className="fixed bottom-6 right-6 h-8 w-8 rounded-lg bg-gray-800 text-white text-xs hover:bg-gray-700"
          aria-label="카메라 피드 펼치기"
        >
          ▢
        </button>
      )}
    </>
  );
}
