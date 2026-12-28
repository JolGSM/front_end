// 세션 종료 후 요약 화면
// 실제 공부 시간 = 세션 종료 응답(3.4), 졸음/딴짓 = 세션 CV 통계(4.2), AI 피드백 = 세션 피드백(5.2)
// 집중률은 (공부 시간 - 졸음/딴짓 시간) / 공부 시간으로 프론트에서 계산
// 집중 타임라인 = 세션 화면에서 1초마다 기록한 상태 구간(lib/utils/focus-timeline.ts)을 길이 비율대로 이어 붙인 막대

'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/common/Logo';
import { formatElapsedTime } from '@/lib/utils/date';
import { CvSummary } from '@/lib/api/cv';
import { SessionFeedbackContent } from '@/lib/api/feedback';
import { FocusSegment, FocusState } from '@/lib/utils/focus-timeline';

interface Props {
  title: string;
  totalTimeLabel: string;
  studySeconds: number | null;
  cvSummary: CvSummary | null;
  feedback: SessionFeedbackContent | null;
  timeline: FocusSegment[];
  isSessionOpen?: boolean; // 아직 끝나지 않은 세션 — AI 피드백 대신 안내
}

const TIMELINE_STYLE: Record<FocusState, { label: string; bar: string; dot: string }> = {
  focus: { label: '집중', bar: 'bg-emerald-400', dot: 'bg-emerald-400' },
  drowsy: { label: '졸음', bar: 'bg-red-400', dot: 'bg-red-400' },
  distraction: { label: '딴짓', bar: 'bg-amber-400', dot: 'bg-amber-400' },
  paused: { label: '정지', bar: 'bg-blue-400', dot: 'bg-blue-400' },
};

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
}

function formatDuration(ms: number): string {
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return m > 0 ? `${m}분 ${sec}초` : `${sec}초`;
}

function FocusTimeline({ segments }: { segments: FocusSegment[] }) {
  const start = segments[0]?.start ?? 0;
  const end = segments[segments.length - 1]?.end ?? 0;
  const total = end - start;
  const hasData = segments.length > 0 && total >= 1000;

  // 상태별 합계 (범례 옆에 표시)
  const totals: Record<FocusState, number> = { focus: 0, drowsy: 0, distraction: 0, paused: 0 };
  for (const s of segments) totals[s.state] += s.end - s.start;

  return (
    <div className="rounded-2xl bg-gray-100 p-4 dark:bg-gray-800/60">
      <p className="mb-3 text-sm font-medium text-gray-600 dark:text-gray-300">집중 타임라인</p>
      {hasData ? (
        <>
          <div
            role="img"
            aria-label={`집중 타임라인: ${(Object.keys(totals) as FocusState[])
              .filter((k) => totals[k] > 0)
              .map((k) => `${TIMELINE_STYLE[k].label} ${formatDuration(totals[k])}`)
              .join(', ')}`}
            className="flex h-3 overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700"
          >
            {segments.map((s, i) => {
              const width = ((s.end - s.start) / total) * 100;
              if (width <= 0) return null;
              return (
                <span
                  key={i}
                  title={`${TIMELINE_STYLE[s.state].label} ${formatClock(s.start)} ~ ${formatClock(s.end)} (${formatDuration(s.end - s.start)})`}
                  className={`h-full ${TIMELINE_STYLE[s.state].bar}`}
                  style={{ width: `${width}%` }}
                />
              );
            })}
          </div>
          <div className="mt-1.5 flex justify-between text-xs text-gray-400">
            <span>{formatClock(start)}</span>
            <span>{formatClock(end)}</span>
          </div>
        </>
      ) : (
        <>
          <div className="flex h-3 overflow-hidden rounded-full bg-gray-300 dark:bg-gray-700" />
          <p className="mt-2 text-xs text-gray-400">타임라인 데이터가 없습니다</p>
        </>
      )}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
        {(Object.keys(TIMELINE_STYLE) as FocusState[]).map((k) => (
          <span key={k} className="flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${TIMELINE_STYLE[k].dot}`} />
            {TIMELINE_STYLE[k].label}
            {hasData && totals[k] > 0 && <span className="text-gray-400">{formatDuration(totals[k])}</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function formatSeconds(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `총 ${m}분 ${s}초` : `총 ${s}초`;
}

export function SessionSummary({ title, totalTimeLabel, studySeconds, cvSummary, feedback, timeline, isSessionOpen = false }: Props) {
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
    <div className="min-h-screen bg-white p-4 sm:p-8 dark:bg-gray-950">
      <div className="mx-auto max-w-5xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3 sm:mb-8">
          <div className="flex items-center gap-2">
            <Logo />
            <span className="text-gray-300 dark:text-gray-700">|</span>
            <span className="text-sm text-gray-500">세션 완료</span>
          </div>
          <Link
            href="/dashboard"
            className="flex min-h-11 items-center whitespace-nowrap rounded-full bg-emerald-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-emerald-600"
          >
            대시보드로 이동
          </Link>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
          <div>
            <h2 className="mb-4 break-words text-lg font-bold [overflow-wrap:anywhere] dark:text-gray-100">{/세션$/.test(title) ? `${title} 요약` : `${title} 세션 요약`}</h2>

            {/* 세로 모바일(640px 미만)은 카드마다 한 줄(제목 왼쪽·숫자 오른쪽)로 쌓고, 넓은 화면은 3칸 */}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-gray-100 px-4 py-3 sm:block sm:p-4 dark:bg-gray-800/60">
                <p className="text-sm text-gray-500 sm:mb-1">총 세션 시간</p>
                <p className="whitespace-nowrap text-xl font-bold tabular-nums text-gray-900 sm:text-2xl dark:text-gray-100">{totalTimeLabel}</p>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-gray-100 px-4 py-3 sm:block sm:p-4 dark:bg-gray-800/60">
                <p className="text-sm text-gray-500 sm:mb-1">실제 공부 시간</p>
                <p className="whitespace-nowrap text-xl font-bold tabular-nums text-emerald-500 sm:text-2xl">
                  {studySeconds !== null ? formatElapsedTime(studySeconds) : '-'}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-gray-100 px-4 py-3 sm:block sm:p-4 dark:bg-gray-800/60">
                <p className="text-sm text-gray-500 sm:mb-1">집중률</p>
                <p className="whitespace-nowrap text-xl font-bold tabular-nums text-emerald-500 sm:text-2xl">{focusRate !== null ? `${focusRate}%` : '-'}</p>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4">
              {detections.map((d) => (
                <div key={d.label} className={`rounded-2xl p-4 ${d.tone}`}>
                  <p className="mb-1 text-sm">{d.label}</p>
                  <p className="text-xl font-bold">{d.count}</p>
                  <p className="text-xs opacity-70">{d.duration}</p>
                </div>
              ))}
            </div>

            <FocusTimeline segments={timeline} />
          </div>

          <aside className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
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
              <p className="mb-4 text-sm text-gray-400">
                {isSessionOpen ? '아직 진행 중인 세션이에요. 세션을 종료하면 AI 피드백이 만들어져요.' : '아직 AI 피드백이 없습니다.'}
              </p>
            )}
            <p className="mb-4 border-t border-gray-300 pt-3 text-xs text-gray-400 dark:border-gray-700">
              {/* 백엔드가 세션 피드백을 만들 때(GET /ai/llm/feedback/session/{id}) DB에 바로 저장함 — 따로 저장 API 없음 */}
              {feedback ? '✓ 이 피드백은 자동으로 저장되어 피드백 기록에서 다시 볼 수 있어요' : '피드백이 만들어지면 자동으로 저장돼요'}
            </p>

            <div className="flex gap-2">
              <Link
                href="/feedback?type=session"
                className="flex min-h-11 flex-1 items-center justify-center rounded-xl border border-gray-300 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-200 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                피드백 기록 보기
              </Link>
              <button
                onClick={() => router.push('/session')}
                className="min-h-11 flex-1 rounded-xl bg-emerald-500 py-2.5 text-sm font-medium text-white hover:bg-emerald-600"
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
