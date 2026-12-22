// 세션 종료 후 요약 화면
// 실제 공부 시간 = 세션 종료 응답(3.4), 졸음/딴짓 = 세션 CV 통계(4.2), AI 피드백 = 세션 피드백(5.2)
// 집중률은 (공부 시간 - 졸음/딴짓 시간) / 공부 시간으로 프론트에서 계산

'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/common/Logo';
import { formatElapsedTime } from '@/lib/utils/date';
import { CvSummary } from '@/lib/api/cv';
import { SessionFeedbackContent } from '@/lib/api/feedback';

interface Props {
  title: string;
  totalTimeLabel: string;
  studySeconds: number | null;
  cvSummary: CvSummary | null;
  feedback: SessionFeedbackContent | null;
}

function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `총 ${m}분 ${s}초` : `총 ${s}초`;
}

export function SessionSummary({ title, totalTimeLabel, studySeconds, cvSummary, feedback }: Props) {
  const router = useRouter();

  const lostSeconds = cvSummary ? cvSummary.totalDrowsySeconds + cvSummary.totalDistractionSeconds : 0;
  const focusRate =
    studySeconds && cvSummary ? Math.max(0, Math.round(((studySeconds - lostSeconds) / studySeconds) * 100)) : null;

  const detections = [
    {
      label: '졸음 감지',
      count: cvSummary ? `${cvSummary.drowsyCount}회` : '-',
      duration: cvSummary ? formatSeconds(cvSummary.totalDrowsySeconds) : '-',
      tone: 'bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400',
    },
    {
      label: '딴짓 감지',
      count: cvSummary ? `${cvSummary.distractionCount}회` : '-',
      duration: cvSummary ? formatSeconds(cvSummary.totalDistractionSeconds) : '-',
      tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    },
  ];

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
                <p className="text-2xl font-bold text-emerald-500">
                  {studySeconds !== null ? formatElapsedTime(studySeconds) : '-'}
                </p>
              </div>
              <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
                <p className="mb-1 text-sm text-gray-500">집중률</p>
                <p className="text-2xl font-bold text-emerald-500">{focusRate !== null ? `${focusRate}%` : '-'}</p>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-4">
              {detections.map((d) => (
                <div key={d.label} className={`rounded-2xl p-4 ${d.tone}`}>
                  <p className="mb-1 text-sm">{d.label}</p>
                  <p className="text-xl font-bold">{d.count}</p>
                  <p className="text-xs opacity-70">{d.duration}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800/60">
              <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">집중 타임라인</p>
              <div className="flex h-3 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700" />
              <p className="mt-2 text-xs text-gray-400">타임라인 데이터가 없습니다</p>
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
            {feedback ? (
              <>
                <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">{feedback.summary}</p>
                <p className="mb-3 text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-semibold text-gray-800 dark:text-gray-100">분석:</span> {feedback.analysis}
                </p>
                <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">
                  <span className="font-semibold text-gray-800 dark:text-gray-100">제안:</span> {feedback.advice}
                </p>
              </>
            ) : (
              <p className="mb-4 text-sm text-gray-400">아직 AI 피드백이 없습니다.</p>
            )}
            <p className="mb-4 border-t border-gray-200 pt-3 text-xs text-gray-400 dark:border-gray-700">
              {/* 백엔드가 세션 피드백을 만들 때(GET /ai/llm/feedback/session/{id}) DB에 바로 저장함 — 따로 저장 API 없음 */}
              {feedback ? '✓ 이 피드백은 자동으로 저장되어 피드백 기록에서 다시 볼 수 있어요' : '피드백이 만들어지면 자동으로 저장돼요'}
            </p>

            <div className="flex gap-2">
              <Link
                href="/feedback?type=session"
                className="flex flex-1 items-center justify-center rounded-xl border border-gray-200 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                피드백 기록 보기
              </Link>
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
