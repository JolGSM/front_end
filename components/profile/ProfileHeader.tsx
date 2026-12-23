'use client';

// 프로필 상단: 아바타 + 이름/이메일/연속 학습일 + 편집 버튼
// 아바타 사진은 브라우저에만 저장된 사진(업로드 API가 없을 때) → 서버 사진 → 이름 첫 글자 순으로 보여줌

import { useLocalProfileImage } from '@/hooks/useLocalProfileImage';
import { resolveProfileImageUrl } from '@/lib/api/profileImage';

interface Props {
  userId: string;
  profileImageUrl?: string | null;
  name: string;
  email: string;
  bio?: string;
  streakDays: number;
  onEditClick: () => void;
}

export function ProfileHeader({ userId, profileImageUrl, name, email, bio, streakDays, onEditClick }: Props) {
  const { image } = useLocalProfileImage(userId);
  const shown = image ?? resolveProfileImageUrl(profileImageUrl);
  return (
    <div className="mb-6 flex items-start justify-between">
      <div className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-300 text-xl font-bold text-gray-500 dark:bg-gray-700 dark:text-gray-300">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL/외부 주소라 next/image 최적화 대상이 아님
            <img src={shown} alt="" className="h-full w-full object-cover" />
          ) : (
            name.slice(0, 1)
          )}
        </span>
        <div>
          <p className="text-xl font-bold dark:text-gray-100">{name}</p>
          <p className="text-sm text-gray-400">
            {email && `${email} · `}<span className="text-amber-500">🔥 {streakDays}일 연속</span>
          </p>
          {bio && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{bio}</p>}
        </div>
      </div>

      {/* ⚠️ 프로필 수정 API 연동 전까지 스텁 */}
      <button
        onClick={onEditClick}
        className="min-h-11 rounded-full border border-gray-300 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
      >
        프로필 편집
      </button>
    </div>
  );
}
