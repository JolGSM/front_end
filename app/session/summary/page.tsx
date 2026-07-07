/*세션 종료 후 요약 화면*/
// 총 세션 시간(total)만 세션 화면에서 실제로 넘어온 값이고,
// 나머지 통계·AI 피드백은 백엔드(session-service, AI-LLM) 완성되면 실제 데이터로 교체 예정

'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { SessionSummary } from '@/components/session/SessionSummary';
import { formatElapsedTime } from '@/lib/utils/date';

function SessionSummaryContent() {
  const searchParams = useSearchParams();
  const totalSeconds = Number(searchParams.get('total') ?? 0);
  const title = searchParams.get('title') ?? '학습 세션';

  return <SessionSummary title={title} totalTimeLabel={formatElapsedTime(totalSeconds)} />;
}

export default function SessionSummaryPage() {
  return (
    <Suspense>
      <SessionSummaryContent />
    </Suspense>
  );
}
