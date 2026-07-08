// JolGSM 로고 — 초록색 볼드 워드마크 한 덩어리

interface Props {
  className?: string;
}

export function Logo({ className = '' }: Props) {
  return <span className={`text-xl font-bold text-emerald-500 ${className}`}>JolGSM</span>;
}
