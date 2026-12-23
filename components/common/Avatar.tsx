'use client';

// 공통 프로필 아바타 — 사진 주소가 있으면 사진, 없거나 못 불러오면 이름 첫 글자
// 주소는 resolveProfileImageUrl로 정리(서버 상대 경로면 /api/proxy를 거쳐 로그인 쿠키로 받음)

import { useState } from 'react';
import { resolveProfileImageUrl } from '@/lib/api/profileImage';

interface Props {
  name: string;
  imageUrl?: string | null;
  className?: string; // 크기·글자 크기 (기본 h-10 w-10)
}

export function Avatar({ name, imageUrl, className = 'h-10 w-10' }: Props) {
  const src = resolveProfileImageUrl(imageUrl);
  // 실패한 주소를 기억 — 주소가 바뀌면 다시 시도
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && failedSrc !== src;

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200 ${className}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- 사용자 업로드 이미지(외부/프록시 주소)라 next/image 최적화 대상이 아님
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />
      ) : (
        name.slice(0, 1) || '?'
      )}
    </span>
  );
}
