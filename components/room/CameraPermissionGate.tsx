// 스터디룸 입장 시 카메라 화면이 뜨기 전에 보여주는 카메라 권한 안내 화면
// "카메라 허용하기"를 눌러야 그때 브라우저의 실제 카메라 권한 프롬프트가 뜸 (useCameraDetection의 enabled가 그때 true가 됨)

interface Props {
  onAllow: () => void;
  onSkip: () => void;
}

const CHECKLIST = [
  '영상은 서버에 저장되지 않습니다',
  '언제든 설정에서 권한을 해제할 수 있습니다',
  '권한 거부 시 세션 시작이 제한됩니다',
];

export function CameraPermissionGate({ onAllow, onSkip }: Props) {
  return (
    <div className="flex min-h-screen flex-1 flex-col items-center justify-center bg-white px-4 dark:bg-gray-950">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-6 rounded-full bg-gray-200 dark:bg-gray-700" />
        <span className="h-1.5 w-6 rounded-full bg-gray-200 dark:bg-gray-700" />
        <span className="h-1.5 w-6 rounded-full bg-emerald-400" />
      </div>

      {/* 크기/투명도/그림자가 마우스와 상관없이 저절로 커졌다 작아졌다를 반복 — app/globals.css의 camera-gate-pulse */}
      <div className="camera-gate-pulse mt-8 flex h-24 w-24 items-center justify-center rounded-full">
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
