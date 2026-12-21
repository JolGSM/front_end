// JolGSM 로고 — public/JolGSM_logo_transparent.png 이미지 그대로 사용, 누르면 대시보드로 이동
// 텍스트 로고와 달리 크기는 font-size가 아니라 height로 조절함 (className에 h-* 클래스로 덮어쓰기)

import Image from 'next/image';
import Link from 'next/link';

interface Props {
  className?: string;
}

export function Logo({ className = '' }: Props) {
  return (
    <Link href="/dashboard" prefetch={false} aria-label="대시보드로 이동" className="inline-flex min-h-11 items-center">
      <Image
        src="/JolGSM_logo_transparent.png"
        alt="JolGSM"
        width={274}
        height={76}
        priority
        className={`h-6 w-auto ${className}`}
      />
    </Link>
  );
}
