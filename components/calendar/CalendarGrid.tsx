// 달력 격자(월 뷰)를 그리는 컴포넌트
// 날짜 계산 로직만 갖고 있고, 일정 데이터는 몰라도 됨 (eventDates만 받음)

import { toDateString } from '@/lib/utils/date';

interface CalendarGridProps {
  year: number;
  month: number;
  selectedDate: string;
  eventDates: string[];
  onSelectDate: (date: string) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarGrid({
  year,
  month,
  selectedDate,
  eventDates,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
}: CalendarGridProps) {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  const startOffset = firstDay.getDay(); // 일요일 시작 기준 (getDay()는 0=일 ~ 6=토)
  const daysInMonth = lastDay.getDate();
  const prevLastDay = new Date(year, month - 1, 0).getDate();

  const cells: { day: number; inMonth: boolean; dateStr: string }[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    cells.push({ day: prevLastDay - i, inMonth: false, dateStr: '' });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, inMonth: true, dateStr: toDateString(year, month, d) });
  }
  while (cells.length % 7 !== 0) {
    const day = cells.length - (startOffset + daysInMonth) + 1;
    cells.push({ day, inMonth: false, dateStr: '' });
  }

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 flex-1 p-4 sm:p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold dark:text-gray-100">{year}년 {month}월</h2>
        <div className="flex gap-1">
          <button onClick={onPrevMonth} aria-label="이전 달" className="h-11 w-11 rounded-full hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">‹</button>
          <button onClick={onNextMonth} aria-label="다음 달" className="h-11 w-11 rounded-full hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">›</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-x-1 text-sm text-gray-400 mb-2">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center py-2">{w}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-x-1 gap-y-3">
        {cells.map((cell, i) => {
          const isSelected = cell.dateStr === selectedDate;
          const hasEvent = cell.inMonth && eventDates.includes(cell.dateStr);

          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <button
                disabled={!cell.inMonth}
                onClick={() => cell.inMonth && onSelectDate(cell.dateStr)}
                aria-label={cell.inMonth ? `${cell.dateStr}${hasEvent ? ', 일정 있음' : ''}` : undefined}
                aria-pressed={cell.inMonth ? isSelected : undefined}
                className="flex h-11 w-full items-center justify-center"
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm
                    ${!cell.inMonth ? 'text-gray-300 dark:text-gray-700' : 'text-gray-700 dark:text-gray-300'}
                    ${isSelected ? 'bg-emerald-500 font-semibold text-white' : ''}
                  `}
                >
                  {cell.day}
                </span>
              </button>
              {hasEvent && !isSelected && (
                <span className="w-1 h-1 rounded-full bg-emerald-400" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}