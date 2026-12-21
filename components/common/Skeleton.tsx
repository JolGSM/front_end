// 데이터를 불러오는 동안 보여 주는 회색 자리표시자 — 빈 화면이나 0%가 정상 데이터처럼 보이지 않게 함

interface Props {
  className?: string;
}

export function Skeleton({ className = '' }: Props) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-gray-200/70 dark:bg-gray-700/60 ${className}`} />;
}

// 화면 읽기 프로그램용 "불러오는 중" 안내 + 여러 줄 자리표시자
export function SkeletonList({ rows = 3, rowClassName = 'h-14' }: { rows?: number; rowClassName?: string }) {
  return (
    <div role="status" aria-label="불러오는 중" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={rowClassName} />
      ))}
    </div>
  );
}
