// 세션 종료 후 요약 화면
// ⚠️ totalTimeLabel(총 세션 시간)만 실제 값이고, 나머지 통계·AI 피드백은 정적 목업.
// GET /ai/cv/sessions/{id}/summary, /ai/llm/feedback/session/{id}는 URL만 문서에 있고 응답 필드명이 없어서 연동을 보류함

'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/common/Logo';

interface Props {
  title: string;
  totalTimeLabel: string;
}

const MOCK_ACTIVE_TIME = '1:18:05';
const MOCK_FOCUS_RATE = '85%';

const MOCK_DETECTIONS = [
  { label: '졸음 감지', count: 3, duration: '총 4분 12초', tone: 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400' },
  { label: '딴짓 감지', count: 5, duration: '총 6분 48초', tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400' },
  { label: '일시정지', count: 2, duration: '총 3분 13초', tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400' },
];

const MOCK_TIMELINE = [
  { color: 'bg-emerald-400', widthPercent: 22 },
  { color: 'bg-red-400', widthPercent: 4 },
  { color: 'bg-emerald-400', widthPercent: 22 },
  { color: 'bg-amber-400', widthPercent: 4 },
  { color: 'bg-emerald-400', widthPercent: 22 },
  { color: 'bg-blue-400', widthPercent: 3 },
  { color: 'bg-emerald-400', widthPercent: 23 },
];

export function SessionSummary({ title, totalTimeLabel }: Props) {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-white p-8 dark:bg-gray-950">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="text-gray-300 dark:text-gray-700">|</span>
            <span className="text-sm text-gray-500">세션 완료</span>
          </div>
          <Link
            href="/dashboard"
            className="rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600"
          >
            대시보드로 이동
          </Link>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div>
            <h2 className="mb-4 text-lg font-bold dark:text-gray-100">{title} 세션 요약</h2>

            <div className="mb-4 grid grid-cols-3 gap-4">
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
                <p className="mb-1 text-sm text-gray-500">총 세션 시간</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{totalTimeLabel}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
                <p className="mb-1 text-sm text-gray-500">실제 공부 시간</p>
                <p className="text-2xl font-bold text-emerald-500">{MOCK_ACTIVE_TIME}</p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
                <p className="mb-1 text-sm text-gray-500">집중률</p>
                <p className="text-2xl font-bold text-emerald-500">{MOCK_FOCUS_RATE}</p>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-3 gap-4">
              {MOCK_DETECTIONS.map((d) => (
                <div key={d.label} className={`rounded-2xl p-4 ${d.tone}`}>
                  <p className="mb-1 text-sm">{d.label}</p>
                  <p className="text-xl font-bold">{d.count}회</p>
                  <p className="text-xs opacity-70">{d.duration}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
              <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">집중 타임라인</p>
              <div className="flex h-3 overflow-hidden rounded-full">
                {MOCK_TIMELINE.map((seg, i) => (
                  <div key={i} className={seg.color} style={{ width: `${seg.widthPercent}%` }} />
                ))}
              </div>
              <div className="mt-2 flex justify-between text-xs text-gray-400">
                <span>09:00</span>
                <span>09:30</span>
                <span>10:00</span>
                <span>10:32</span>
              </div>
              <div className="mt-3 flex gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />집중
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-red-400" />졸음
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />딴짓
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-blue-400" />정지
                </span>
              </div>
            </div>
          </div>

          <aside className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <h3 className="font-bold dark:text-gray-100">AI 세션 피드백</h3>
            </div>
            <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
              이번 세션은 <span className="font-medium text-emerald-600 dark:text-emerald-400">{MOCK_FOCUS_RATE} 집중률</span>을 기록했습니다.
            </p>
            <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-800 dark:text-gray-100">강점:</span> 초반 30분간 높은 집중력을 유지했습니다. 어려운
              개념에 도전할 때 이 시간대를 활용하세요.
            </p>
            <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-800 dark:text-gray-100">개선점:</span> 50분 경과 후 졸음이 집중됐습니다. 45분
              간격으로 5분 휴식을 취하면 집중 유지에 효과적입니다.
            </p>
            <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-800 dark:text-gray-100">제안:</span> 다음 세션에서는 포모도로 기법(25분 집중 + 5분
              휴식)을 시도해보세요.
            </p>
            <p className="mb-4 border-t border-gray-200 pt-3 text-xs text-gray-400 dark:border-gray-700">
              분석 기반: MediaPipe Face Mesh · EAR/Head Pose
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => console.log('피드백 저장')}
                className="flex-1 rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                피드백 저장
              </button>
              <button
                onClick={() => router.push('/session')}
                className="flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-medium text-white hover:bg-emerald-600"
              >
                새 세션 시작
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
