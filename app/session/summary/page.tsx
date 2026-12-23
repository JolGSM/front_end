/*세션 종료 후 요약 화면*/
// 총 세션 시간(total)은 화면 타이머 값, 실제 공부 시간(study)은 세션 종료 응답(POST /sessions/{id}/end)의 total_study_seconds
// sessionId가 있으면 세션 CV 통계와 세션 AI 피드백을 불러옴
// 집중 타임라인은 세션 화면이 sessionStorage에 남긴 기록(lib/utils/focus-timeline.ts)

'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SessionSummary } from '@/components/session/SessionSummary';
import { formatElapsedTime } from '@/lib/utils/date';
import { CvSummary, fetchSessionCvSummary } from '@/lib/api/cv';
import { fetchSessionFeedback, SessionFeedbackContent } from '@/lib/api/feedback';
import { fetchSession } from '@/lib/api/sessions';
import { FocusSegment, loadFocusTimeline } from '@/lib/utils/focus-timeline';

// URL 값은 사용자가 바꿀 수 있으므로 0 이상 유한한 숫자만 받음 (아니면 null → 화면에 "-")
function toSeconds(value: string | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

function SessionSummaryContent() {
  const searchParams = useSearchParams();
  const totalSeconds = toSeconds(searchParams.get('total'));
  const studySeconds = toSeconds(searchParams.get('study'));
  const title = (searchParams.get('title') ?? '').trim().slice(0, 100) || '학습 세션';
  const rawSessionId = searchParams.get('sessionId');
  const sessionId = rawSessionId && /^\d+$/.test(rawSessionId) ? rawSessionId : null;

  const [cvSummary, setCvSummary] = useState<CvSummary | null>(null);
  const [feedback, setFeedback] = useState<SessionFeedbackContent | null>(null);
  const [isSessionOpen, setIsSessionOpen] = useState(false); // 아직 끝나지 않은 세션이면 피드백을 만들지 않음
  const [timeline] = useState<FocusSegment[]>(() => (typeof window === 'undefined' ? [] : loadFocusTimeline(sessionId)));

  useEffect(() => {
    if (!sessionId) return;
    fetchSessionCvSummary(sessionId).then(setCvSummary).catch(() => {});
    // 세션 피드백 조회는 백엔드에서 피드백을 생성·저장하므로, 종료된 세션일 때만 요청
    // (진행 중인 세션 요약 URL을 열어도 피드백이 만들어지지 않게)
    fetchSession(sessionId)
      .then((session) => {
        if (session.status !== '종료') {
          setIsSessionOpen(true);
          return;
        }
        return fetchSessionFeedback(sessionId).then(setFeedback);
      })
      .catch(() => {});
  }, [sessionId]);

  return (
    <SessionSummary
      title={title}
      totalTimeLabel={totalSeconds !== null ? formatElapsedTime(totalSeconds) : '-'}
      studySeconds={studySeconds}
      cvSummary={cvSummary}
      feedback={feedback}
      timeline={timeline}
      isSessionOpen={isSessionOpen}
    />
  );
}

export default function SessionSummaryPage() {
  return (
    <Suspense>
      <SessionSummaryContent />
    </Suspense>
  );
}
