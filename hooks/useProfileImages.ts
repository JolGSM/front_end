// 여러 사용자의 프로필 사진 주소를 한 번에 — 스터디룸 참가자처럼 id·닉네임만 아는 경우에 씀
// GET /users/{id}로 profile_image_url을 받아 화면을 옮겨도 다시 요청하지 않도록 탭 안에서 5분 동안 기억함

import { useEffect, useState } from 'react';
import { fetchUserProfile } from '@/lib/api/users';

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; url: Promise<string | null> }>();

function lookup(userId: string): Promise<string | null> {
  const hit = cache.get(userId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.url;
  const url = fetchUserProfile(userId)
    .then((u) => u.profileImageUrl)
    .catch(() => null);
  cache.set(userId, { at: Date.now(), url });
  return url;
}

// 내 사진을 바꾼 뒤 다른 화면에서 예전 주소를 쓰지 않도록 캐시에서 지움
export function forgetProfileImage(userId: string): void {
  cache.delete(userId);
}

export function useProfileImages(userIds: string[]): Record<string, string | null> {
  const [images, setImages] = useState<Record<string, string | null>>({});
  const key = [...new Set(userIds.filter((id) => /^\d+$/.test(id)))].sort().join(',');

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const ids = key.split(',');
    Promise.all(ids.map(async (id) => [id, await lookup(id)] as const)).then((pairs) => {
      if (!cancelled) setImages((prev) => ({ ...prev, ...Object.fromEntries(pairs) }));
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  return images;
}
