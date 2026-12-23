/*통계: 활동별 통계 / 패턴 분석 두 화면을 화살표로 넘겨보는 페이지*/
// /dashboard/activity-stats·/dashboard/pattern·/dashboard/weekly-report·/ai/cv/users/{id}/summary에 연동됨

'use client';
import { useState } from 'react';
import { Header } from '@/components/common/Header';
import { ActivityStatsView } from '@/components/stats/ActivityStatsView';
import { PatternAnalysisView } from '@/components/stats/PatternAnalysisView';

const PAGES = ['활동별 통계', '패턴 분석'] as const;

export default function StatsPage() {
  const [pageIndex, setPageIndex] = useState(0);

  return (
    <div className="flex flex-col md:flex-row">
      <Header />

      <div className="min-w-0 flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 flex items-center gap-2">
            <button
              onClick={() => setPageIndex((i) => Math.max(0, i - 1))}
              disabled={pageIndex === 0}
              aria-label="이전 화면"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-300 dark:hover:bg-gray-800"
            >
              ‹
            </button>
            <h2 className="text-2xl font-bold dark:text-gray-100">{PAGES[pageIndex]}</h2>
            <button
              onClick={() => setPageIndex((i) => Math.min(PAGES.length - 1, i + 1))}
              disabled={pageIndex === PAGES.length - 1}
              aria-label="다음 화면"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-transparent dark:text-gray-300 dark:hover:bg-gray-800"
            >
              ›
            </button>
          </div>

          {pageIndex === 0 ? <ActivityStatsView /> : <PatternAnalysisView />}
        </div>
      </div>
    </div>
  );
}
