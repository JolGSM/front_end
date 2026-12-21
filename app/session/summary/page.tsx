/*세션 종료 후 요약 화면*/
// 총 세션 시간(total)은 화면 타이머 값, 실제 공부 시간(study)은 세션 종료 응답(POST /sessions/{id}/end)의 total_study_seconds
// sessionId가 있으면 세션 CV 통계와 세션 AI 피드백을 불러옴

'use client';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SessionSummary } from '@/components/session/SessionSummary';
import { formatElapsedTime } from '@/lib/utils/date';
import { CvSummary, fetchSessionCvSummary } from '@/lib/api/cv';
import { fetchSessionFeedback, SessionFeedbackContent } from '@/lib/api/feedback';

function SessionSummaryContent() {
  const searchParams = useSearchParams();
  const totalSeconds = Number(searchParams.get('total') ?? 0);
  const studyParam = searchParams.get('study');
  const studySeconds = studyParam !== null ? Number(studyParam) : null;
  const title = searchParams.get('title') ?? '학습 세션';
  const sessionId = searchParams.get('sessionId');

  const [cvSummary, setCvSummary] = useState<CvSummary | null>(null);
  const [feedback, setFeedback] = useState<SessionFeedbackContent | null>(null);

  useEffect(() => {
    if (!sessionId) return;
    fetchSessionCvSummary(sessionId).then(setCvSummary).catch(() => {});
    fetchSessionFeedback(sessionId).then(setFeedback).catch(() => {});
  }, [sessionId]);

  return (
    <SessionSummary
      title={title}
      totalTimeLabel={formatElapsedTime(totalSeconds)}
      studySeconds={studySeconds}
      cvSummary={cvSummary}
      feedback={feedback}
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
