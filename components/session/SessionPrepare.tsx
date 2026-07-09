// 학습 세션 시작 전 준비 화면: 활동 선택 + 기기 상태 확인
// ⚠️ "캘린더 일정에서 활동 선택" 목록은 calendar-service 오늘 일정과 연결해야 하고,
// "웹 차단 목록 활성화" 문구는 block-service 연동이 필요해서 지금은 하드코딩 — 나중에 요청 오면 실제 데이터로 교체
// 카메라 미리보기/정상 배지만 useCameraDetection의 실제 값을 그대로 씀

import { VideoRefCallback } from '@/hooks/useCameraDetection';

export interface ActivityOption {
  id: string;
  title: string;
  timeRangeLabel: string; // "14:00 - 15:30"
  targetDurationLabel: string; // "목표 1시간 30분"
}

// ⚠️ calendar-service 오늘 일정 연동 전까지 쓰는 고정 목록
export const MOCK_ACTIVITY_OPTIONS: ActivityOption[] = [
  { id: '1', title: '물리 역학', timeRangeLabel: '14:00 - 15:30', targetDurationLabel: '목표 1시간 30분' },
  { id: '2', title: '화학 유기', timeRangeLabel: '16:00 - 17:00', targetDurationLabel: '목표 1시간' },
];

// ⚠️ AI-CV(얼굴/조명 인식), block-service(웹 차단 목록) 연동 전까지 쓰는 고정 체크리스트
const DEVICE_CHECKLIST = ['얼굴이 정상적으로 인식됨', '조명이 충분함', '웹 차단 목록 활성화됨 (3개 사이트)'];

interface Props {
  activities: ActivityOption[];
  selectedActivityId: string;
  onSelectActivity: (id: string) => void;
  videoRef: VideoRefCallback;
  isCameraOn: boolean;
  cameraError: string | null;
  onStart: () => void;
}

export function SessionPrepare({
  activities,
  selectedActivityId,
  onSelectActivity,
  videoRef,
  isCameraOn,
  cameraError,
  onStart,
}: Props) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-12 dark:bg-gray-950">
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">세션을 시작할 준비가 되었나요?</h1>
          <p className="mt-2 text-sm text-gray-400">활동을 선택하고 카메라 상태를 확인하세요</p>
        </div>

        <div className="mb-4 rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">캘린더 일정에서 활동 선택</p>
          <div className="flex flex-col gap-2">
            {activities.map((activity) => {
              const isSelected = activity.id === selectedActivityId;
              return (
                <button
                  key={activity.id}
                  onClick={() => onSelectActivity(activity.id)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left ${
                    isSelected
                      ? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-700 dark:bg-emerald-500/10'
                      : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800/40'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`h-2 w-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-100">{activity.title}</span>
                  </span>
                  <span className="text-xs text-gray-400">
                    {activity.timeRangeLabel} · {activity.targetDurationLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-6 rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">기기 상태 확인</p>
          <div className="flex gap-4">
            <div className="relative flex h-28 w-40 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-800 dark:bg-gray-900">
              <span
                className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isCameraOn
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
                }`}
              >
                {isCameraOn ? '정상' : '확인 중'}
              </span>

              {/* isCameraOn이 false일 때도 video는 계속 마운트 — 언마운트하면 srcObject 재연결이 끊기는 버그가 생김 */}
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className={`h-full w-full -scale-x-100 object-cover ${isCameraOn ? '' : 'hidden'}`}
              />
              {!isCameraOn && (
                <>
                  <span className="h-3 w-3 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <p className="mt-2 text-xs text-gray-400">{cameraError ?? '카메라 미리보기'}</p>
                </>
              )}
            </div>

            <ul className="flex flex-1 flex-col justify-center gap-2">
              {DEVICE_CHECKLIST.map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          onClick={onStart}
          className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-medium text-white hover:bg-emerald-600"
        >
          세션 시작
        </button>
      </div>
    </div>
  );
}
