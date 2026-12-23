// "새 일정 등록" / "일정 수정" 모달 폼
// initialPlan이 있으면 수정 모드, 없으면 선택된 날짜(date)에 새 일정을 생성하는 모드

'use client';
import { FormEvent, useState } from 'react';
import { Plan, Priority } from '@/types/plan';
import { formatDuration, to12HourTime, to24HourTime } from '@/lib/utils/date';

interface Props {
  dateLabel: string;
  initialPlan?: Plan | null;
  isSubmitting: boolean;
  onSubmit: (input: {
    title: string;
    startTime: string;
    endTime: string;
    targetDuration: string;
    priority: Priority;
  }) => void;
  onClose: () => void;
}

const PRIORITIES: Priority[] = ['낮음', '보통', '높음'];
const PERIODS: Array<'오전' | '오후'> = ['오전', '오후'];

// "1:00" ~ "12:59" 같은 12시간 HH:MM 형식만 허용 (오전/오후는 별도 토글로 선택)
const HOUR_MINUTE_PATTERN = /^(0?[1-9]|1[0-2]):([0-5]\d)$/;

// 활동명 최대 길이 — 백엔드 EventCreate.title(max_length=200)과 같게
const TITLE_MAX = 200;

export function PlanForm({ dateLabel, initialPlan, isSubmitting, onSubmit, onClose }: Props) {
  const isEditMode = !!initialPlan;
  const initialStart = initialPlan ? to12HourTime(initialPlan.startTime) : null;
  const initialEnd = initialPlan ? to12HourTime(initialPlan.endTime) : null;

  const [title, setTitle] = useState(initialPlan?.title ?? '');
  const [startHM, setStartHM] = useState(initialStart?.hourMinute ?? '9:00');
  const [startPeriod, setStartPeriod] = useState<'오전' | '오후'>(initialStart?.period ?? '오전');
  const [endHM, setEndHM] = useState(initialEnd?.hourMinute ?? '10:00');
  const [endPeriod, setEndPeriod] = useState<'오전' | '오후'>(initialEnd?.period ?? '오전');
  const [targetDuration, setTargetDuration] = useState(
    initialPlan?.targetDuration ?? formatDuration('09:00', '10:00')
  );
  const [priority, setPriority] = useState<Priority>(initialPlan?.priority ?? '보통');

  const isStartValid = HOUR_MINUTE_PATTERN.test(startHM);
  const isEndValid = HOUR_MINUTE_PATTERN.test(endHM);
  const startTime = isStartValid ? to24HourTime(startHM, startPeriod) : '';
  const endTime = isEndValid ? to24HourTime(endHM, endPeriod) : '';
  const isRangeValid = isStartValid && isEndValid && startTime < endTime;
  const canSubmit = !!title.trim() && !!targetDuration.trim() && isRangeValid;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({ title: title.trim(), startTime, endTime, targetDuration: targetDuration.trim(), priority });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 dark:bg-gray-900">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold dark:text-gray-100">{isEditMode ? '일정 수정' : '새 일정 등록'}</h3>
            <p className="text-sm text-gray-400">{dateLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-m-2 flex h-11 w-11 items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="mb-1 block text-sm text-gray-500">활동명</label>
            <input aria-label="활동명"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 영어 리스닝"
              autoFocus
              required
              maxLength={TITLE_MAX}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
            {title.length >= TITLE_MAX - 20 && (
              <p className="mt-1 text-right text-xs text-gray-400">
                {title.length}/{TITLE_MAX}자
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-sm text-gray-500">시작 시간</label>
              <div className="flex gap-1">
                <input aria-label="시작 시간"
                  type="text"
                  inputMode="numeric"
                  placeholder="9:00"
                  maxLength={5}
                  value={startHM}
                  onChange={(e) => setStartHM(e.target.value)}
                  required
                  className={`w-full min-w-0 rounded-xl border px-3 py-2 text-sm focus:outline-none dark:bg-gray-800 dark:text-gray-100 ${
                    startHM && !isStartValid
                      ? 'border-red-300 focus:border-red-400 dark:border-red-500/50'
                      : 'border-gray-300 focus:border-emerald-400 dark:border-gray-700'
                  }`}
                />
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setStartPeriod(p)}
                    className={`shrink-0 rounded-xl border px-2 py-2 text-xs ${
                      startPeriod === p
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-600 font-medium dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-sm text-gray-500">종료 시간</label>
              <div className="flex gap-1">
                <input aria-label="종료 시간"
                  type="text"
                  inputMode="numeric"
                  placeholder="10:00"
                  maxLength={5}
                  value={endHM}
                  onChange={(e) => setEndHM(e.target.value)}
                  required
                  className={`w-full min-w-0 rounded-xl border px-3 py-2 text-sm focus:outline-none dark:bg-gray-800 dark:text-gray-100 ${
                    endHM && !isEndValid
                      ? 'border-red-300 focus:border-red-400 dark:border-red-500/50'
                      : 'border-gray-300 focus:border-emerald-400 dark:border-gray-700'
                  }`}
                />
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setEndPeriod(p)}
                    className={`shrink-0 rounded-xl border px-2 py-2 text-xs ${
                      endPeriod === p
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-600 font-medium dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {startHM && !isStartValid && (
            <p className="-mt-2 text-xs text-red-500">시작 시간은 시:분 형식으로 입력해 주세요. (예: 1:30)</p>
          )}
          {endHM && !isEndValid && (
            <p className="-mt-2 text-xs text-red-500">종료 시간은 시:분 형식으로 입력해 주세요. (예: 2:30)</p>
          )}
          {isStartValid && isEndValid && startTime >= endTime && (
            <p className="-mt-2 text-xs text-red-500">종료 시간은 시작 시간보다 늦어야 해요.</p>
          )}

          <div>
            <label className="mb-1 block text-sm text-gray-500">목표 시간</label>
            <input aria-label="목표 시간"
              type="text"
              value={targetDuration}
              onChange={(e) => setTargetDuration(e.target.value)}
              placeholder="예: 1시간 30분"
              required
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">중요도</label>
            <div className="flex gap-2">
              {PRIORITIES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm ${
                    priority === p
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-600 font-medium dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
            <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              AI 피드백
            </p>
            {/* ⚠️ AI-LLM 사전 피드백(calendar-service → /ai/llm/feedback/schedule) 연동 전까지 비워둠 */}
          </div>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !canSubmit}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {isSubmitting ? '저장하는 중...' : '저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
