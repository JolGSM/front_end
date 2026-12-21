// "프로필 편집" 모달 — 닉네임 / 한 줄 소개 / 공개 범위 수정

'use client';
import { FormEvent, useState } from 'react';
import { ProfileEditInput, ProfileVisibility } from '@/types/profile';

interface Props {
  initialNickname: string;
  initialBio: string;
  initialVisibility: ProfileVisibility;
  onClose: () => void;
  onSave: (input: ProfileEditInput) => void;
}

const VISIBILITIES: ProfileVisibility[] = ['전체 공개', '친구만', '비공개'];

export function ProfileEditModal({
  initialNickname,
  initialBio,
  initialVisibility,
  onClose,
  onSave,
}: Props) {
  const [nickname, setNickname] = useState(initialNickname);
  const [bio, setBio] = useState(initialBio);
  const [visibility, setVisibility] = useState<ProfileVisibility>(initialVisibility);

  const canSubmit = !!nickname.trim();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSave({ nickname: nickname.trim(), bio: bio.trim(), visibility });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 dark:bg-gray-900">
        <div className="mb-5 flex items-start justify-between">
          <h3 className="text-lg font-bold dark:text-gray-100">프로필 편집</h3>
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
          <div className="flex justify-center">
            <div className="relative">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-gray-200 text-2xl font-bold text-gray-500 dark:bg-gray-700 dark:text-gray-300">
                {nickname.slice(0, 1) || '?'}
              </span>
              {/* ⚠️ 아바타 이미지 업로드는 아직 없음 — 자리표시자 배지만 표시 */}
              <button
                type="button"
                onClick={() => console.log('아바타 변경')}
                aria-label="아바타 변경"
                className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs text-white hover:bg-emerald-600"
              >
                📷
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">닉네임</label>
            <input aria-label="닉네임"
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임을 입력하세요"
              autoFocus
              required
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">한 줄 소개</label>
            <input aria-label="한 줄 소개"
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="예: 2026 수능 목표 D-150"
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">프로필 공개 범위</label>
            <div className="flex gap-2">
              {VISIBILITIES.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setVisibility(v)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm ${
                    visibility === v
                      ? 'border-emerald-400 bg-emerald-50 font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                      : 'border-gray-200 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-gray-200 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
