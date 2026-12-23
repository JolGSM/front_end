// 날짜 관련 변환 로직을 모아두는 유틸 파일
// 컴포넌트/페이지에서 날짜 포맷 바꿀 일 있으면 여기만 고치면 됨

// "2026-07-07" → "7월 7일 화요일" 형태로 변환
export function formatDateLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  return `${date.getMonth() + 1}월 ${date.getDate()}일 ${weekdays[date.getDay()]}요일`;
}

// year, month를 받아서 "YYYY-MM-DD" 형태 날짜 문자열 생성
export function toDateString(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// "09:00", "10:30" → "1시간 30분" 형태로 변환 (오늘의 일정 카드 표시용)
export function formatDuration(startTime: string, endTime: string): string {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const minutes = eh * 60 + em - (sh * 60 + sm);
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours && mins) return `${hours}시간 ${mins}분`;
  if (hours) return `${hours}시간`;
  return `${mins}분`;
}

// "1시간 30분" / "90분" / "2시간" → 분 (해석할 수 없으면 null)
export function parseDurationMinutes(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const hm = t.match(/^(?:(\d+)\s*시간)?\s*(?:(\d+)\s*분?)?$/);
  if (!hm || (hm[1] === undefined && hm[2] === undefined)) return null;
  const minutes = Number(hm[1] ?? 0) * 60 + Number(hm[2] ?? 0);
  return minutes > 0 && minutes <= 24 * 60 ? minutes : null;
}

// 90 → "1시간 30분"
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours && mins) return `${hours}시간 ${mins}분`;
  if (hours) return `${hours}시간`;
  return `${mins}분`;
}

// "2026-07-07" + "09:00" → "2026-07-07T09:00:00" (백엔드가 받는 형식: YYYY-MM-DDTHH:MM:SS, 타임존 오프셋 없음)
export function toIsoDateTime(date: string, time: string): string {
  return `${date}T${time}:00`;
}

// "1:00" + "오후" → "13:00" (24시간 형식, HH:MM)
export function to24HourTime(hourMinute: string, period: '오전' | '오후'): string {
  const [h, m] = hourMinute.split(':').map(Number);
  let hour24 = h % 12;
  if (period === '오후') hour24 += 12;
  return `${String(hour24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// "13:00" → { hourMinute: "1:00", period: "오후" } (오전/오후 입력 폼 초기값 채울 때 사용)
export function to12HourTime(time: string): { hourMinute: string; period: '오전' | '오후' } {
  const [h, m] = time.split(':').map(Number);
  const period = h < 12 ? '오전' : '오후';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { hourMinute: `${hour12}:${String(m).padStart(2, '0')}`, period };
}

// 초 단위 경과 시간 → "01:18:42" 형태 (학습 세션 타이머 표시용)
export function formatElapsedTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
}
// 오늘 날짜를 "YYYY-MM-DD" 형태로 반환
export function getTodayDateString(): string {
  return toLocalDateString(new Date());
}

// Date → 내 기기 시간대 기준 "YYYY-MM-DD"
export function toLocalDateString(date: Date): string {
  return toDateString(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

// 서버가 기록한 시각(created_at 등) → Date. 백엔드는 UTC를 타임존 표시 없이 내려줘서 그냥 읽으면 9시간 어긋남
// (일정의 start_at/end_at은 한국 시각 그대로라 여기에 쓰면 안 됨)
export function parseServerTime(value: string): Date {
  return new Date(/(Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`);
}
