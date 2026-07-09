// 스터디룸 입장 시 카메라 화면이 뜨기 전에 보여주는 카메라 권한 안내 화면
// "카메라 허용하기"를 눌러야 그때 브라우저의 실제 카메라 권한 프롬프트가 뜸 (useCameraDetection의 enabled가 그때 true가 됨)

'use client';
import { useEffect, useRef } from 'react';

interface Props {
  onAllow: () => void;
  onSkip: () => void;
}

const CHECKLIST = [
  '영상은 서버에 저장되지 않습니다',
  '언제든 설정에서 권한을 해제할 수 있습니다',
  '권한 거부 시 세션 시작이 제한됩니다',
];

// 마우스가 원에 가까울수록 진하게 + 살짝 커지게 + 그림자(글로우)도 진하게, 멀수록 반대로 —
// 고정 색상(emerald-500)의 투명도/크기/그림자만 거리에 따라 바꾸는 방식이라 배경이 흰색이든 다크모드든 자연스러움
const MAX_DISTANCE = 360;
const MIN_ALPHA = 0.1;
const MAX_ALPHA = 0.45;
const MIN_SCALE = 1;
const MAX_SCALE = 1.15;
const MIN_SHADOW_BLUR = 10;
const MAX_SHADOW_BLUR = 48;
const MIN_SHADOW_ALPHA = 0.12;
const MAX_SHADOW_ALPHA = 0.4;

function styleForProximity(proximity: number) {
  const alpha = MIN_ALPHA + (MAX_ALPHA - MIN_ALPHA) * proximity;
  const scale = MIN_SCALE + (MAX_SCALE - MIN_SCALE) * proximity;
  const shadowBlur = MIN_SHADOW_BLUR + (MAX_SHADOW_BLUR - MIN_SHADOW_BLUR) * proximity;
  const shadowAlpha = MIN_SHADOW_ALPHA + (MAX_SHADOW_ALPHA - MIN_SHADOW_ALPHA) * proximity;

  return {
    backgroundColor: `rgba(16, 185, 129, ${alpha.toFixed(3)})`,
    transform: `scale(${scale.toFixed(3)})`,
    boxShadow: `0 0 ${shadowBlur.toFixed(1)}px rgba(16, 185, 129, ${shadowAlpha.toFixed(3)})`,
  };
}

export function CameraPermissionGate({ onAllow, onSkip }: Props) {
  const circleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      const circle = circleRef.current;
      if (!circle) return;

      const rect = circle.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distance = Math.hypot(e.clientX - centerX, e.clientY - centerY);
      const proximity = Math.max(0, Math.min(1, 1 - distance / MAX_DISTANCE));

      Object.assign(circle.style, styleForProximity(proximity));
    }

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-white px-4 dark:bg-gray-950">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-6 rounded-full bg-gray-200 dark:bg-gray-700" />
        <span className="h-1.5 w-6 rounded-full bg-gray-200 dark:bg-gray-700" />
        <span className="h-1.5 w-6 rounded-full bg-emerald-400" />
      </div>

      <div
        ref={circleRef}
        style={styleForProximity(0)}
        className="mt-8 flex h-24 w-24 items-center justify-center rounded-full transition-[background-color,box-shadow,transform] duration-150 ease-out"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-900 dark:bg-gray-100" />
      </div>

      <h2 className="mt-6 text-xl font-bold text-gray-900 dark:text-gray-100">카메라 접근을 허용해주세요</h2>
      <p className="mt-3 max-w-sm text-center text-sm leading-relaxed text-gray-500 dark:text-gray-400">
        JolGSM은 학습 중 졸음과 딴짓을 감지하기 위해 카메라가 필요합니다. 영상은 저장되지 않으며 실시간 분석 후
        즉시 폐기됩니다.
      </p>

      <div className="mt-6 w-full max-w-sm rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
        <ul className="flex flex-col gap-2.5">
          {CHECKLIST.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
              <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                ✓
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={onAllow}
        className="mt-6 w-full max-w-sm rounded-full bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600"
      >
        카메라 허용하기
      </button>
      <button
        onClick={onSkip}
        className="mt-3 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
      >
        나중에 하기
      </button>
    </div>
  );
}
