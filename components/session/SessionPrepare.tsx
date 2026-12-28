// 학습 세션 시작 전 준비 화면: 활동 선택 + 기기 상태 확인
// "캘린더 일정에서 활동 선택" 목록은 calendar-service 오늘 일정(app/session/page.tsx에서 조회)
// 웹 차단 항목은 block-service(GET /block-rules)의 활성 규칙 개수, 감지 AI 항목은 로컬 감지 헬퍼 실행 여부를 표시
// 카메라 미리보기/정상 배지만 useCameraDetection의 실제 값을 그대로 씀
// 오른쪽 위 "나가기"는 대시보드로 이동 — 화면을 벗어나면 useCameraDetection 정리 코드가 카메라를 끔

'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { VideoRefCallback } from '@/hooks/useCameraDetection';
import { fetchBlockRules } from '@/lib/api/blockRules';

export interface ActivityOption {
  id: string;
  title: string;
  timeRangeLabel: string; // "14:00 - 15:30"
  targetDurationLabel: string; // "목표 1시간 30분"
}


interface Props {
  activities: ActivityOption[];
  selectedActivityId: string;
  onSelectActivity: (id: string) => void;
  videoRef: VideoRefCallback;
  isCameraOn: boolean;
  cameraError: string | null;
  detectorAvailable: boolean | null; // 로컬 감지 헬퍼 실행 여부 (null = 확인 중)
  blockAgentAvailable: boolean | null; // 웹 차단 에이전트(사용자 PC 트레이 앱) 실행 여부 (null = 확인 중)
  onStart: () => void;
}

export function SessionPrepare({
  activities,
  selectedActivityId,
  onSelectActivity,
  videoRef,
  isCameraOn,
  cameraError,
  detectorAvailable,
  blockAgentAvailable,
  onStart,
}: Props) {
  const [activeBlockCount, setActiveBlockCount] = useState<number | null>(null);

  useEffect(() => {
    fetchBlockRules()
      .then((rules) => setActiveBlockCount(rules.filter((r) => r.isActive).length))
      .catch(() => {});
  }, []);

  const checklist: { label: string; ok: boolean }[] = [
    {
      label:
        detectorAvailable === null
          ? '졸음·딴짓 감지 AI 확인 중'
          : detectorAvailable
            ? '졸음·딴짓 감지 AI 연결됨'
            : '감지 AI 꺼짐 (감지 없이 진행)',
      ok: detectorAvailable === true,
    },
    {
      label:
        activeBlockCount === null
          ? '웹 차단 목록 확인 중'
          : activeBlockCount > 0
            ? `웹 차단 목록 활성화됨 (${activeBlockCount}개 사이트)`
            : '활성화된 웹 차단 목록 없음',
      ok: (activeBlockCount ?? 0) > 0,
    },
    {
      label:
        blockAgentAvailable === null
          ? '웹 차단 확인 중'
          : blockAgentAvailable
            ? '웹 차단 연결됨 (세션 중 사이트 차단)'
            : '웹 차단 꺼짐 (차단 없이 진행 — 설정 > 웹 차단에서 확장 프로그램을 설치하세요)',
      ok: blockAgentAvailable === true,
    },
  ];

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-white px-4 py-12 dark:bg-gray-950">
      <Link
        href="/dashboard"
        className="absolute right-4 top-4 flex min-h-11 items-center rounded-full bg-red-500 px-5 text-sm font-medium text-white shadow-sm hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 sm:right-6 sm:top-6"
      >
        나가기
      </Link>
      <div className="w-full max-w-lg">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">세션을 시작할 준비가 되었나요?</h1>
          <p className="mt-2 text-sm text-gray-400">활동을 선택하고 카메라 상태를 확인하세요</p>
        </div>

        <div className="mb-4 rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
          <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">캘린더 일정에서 활동 선택</p>
          <div className="flex flex-col gap-2">
            {activities.length === 0 && (
              <p className="text-sm text-gray-400">오늘 일정이 없습니다 — 자유 학습으로 시작합니다</p>
            )}
            {activities.map((activity) => {
              const isSelected = activity.id === selectedActivityId;
              return (
                <button
                  key={activity.id}
                  onClick={() => onSelectActivity(activity.id)}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border px-4 py-3 text-left ${
                    isSelected
                      ? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-700 dark:bg-emerald-500/10'
                      : 'border-gray-300 bg-white dark:border-gray-700 dark:bg-gray-800/40'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    <span className="break-words text-sm font-medium text-gray-800 [overflow-wrap:anywhere] dark:text-gray-100">{activity.title}</span>
                  </span>
                  <span className="whitespace-nowrap text-xs text-gray-400">
                    {activity.timeRangeLabel} · {activity.targetDurationLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mb-6 rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
          <p className="mb-1 text-sm text-gray-500 dark:text-gray-400">기기 상태 확인</p>
          <p className="mb-3 text-xs text-gray-400">
            졸음·딴짓 감지를 위해 세션 중 카메라 화면이 분석 서버로 전송되고, 감지 결과(횟수·시간)가 기록돼요.
          </p>
          <div className="flex gap-4">
            <div className="relative flex h-28 w-40 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-emerald-200 bg-white dark:border-emerald-800 dark:bg-gray-900">
              <span
                className={`absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  isCameraOn
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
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
              {checklist.map((item) => (
                <li key={item.label} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                      item.ok
                        ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                        : 'bg-gray-300 text-gray-400 dark:bg-gray-700 dark:text-gray-500'
                    }`}
                  >
                    {item.ok ? '✓' : '–'}
                  </span>
                  {item.label}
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
