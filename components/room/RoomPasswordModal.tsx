// 비공개 스터디룸 입장 전 비밀번호를 확인하는 모달
// CreateRoomModal의 비밀번호 입력 UI(눈 아이콘 토글, emerald 포커스)와 톤을 맞춤

'use client';
import { FormEvent, useState } from 'react';
import { EyeIcon } from '@/components/common/EyeIcon';

interface Props {
  roomName: string;
  onClose: () => void;
  onSubmit: (password: string) => Promise<boolean>;
}

export function RoomPasswordModal({ roomName, onClose, onSubmit }: Props) {
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError('');
    const ok = await onSubmit(password);
    setIsSubmitting(false);
    if (!ok) {
      setError('비밀번호가 올바르지 않습니다');
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 dark:bg-gray-900">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold dark:text-gray-100">🔒 비밀번호 입력</h3>
            <p className="mt-1 text-sm text-gray-400">
              &apos;{roomName}&apos;은 비공개 룸이에요. 비밀번호를 입력해주세요
            </p>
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
            <div className="relative">
              <input
                type={isPasswordVisible ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="비밀번호 입력"
                aria-label="방 비밀번호"
                autoFocus
                required
                className={`w-full rounded-xl border px-3 py-2 pr-10 text-sm focus:outline-none dark:bg-gray-800 dark:text-gray-100 ${
                  error
                    ? 'border-red-300 focus:border-red-400 dark:border-red-500/60'
                    : 'border-gray-300 focus:border-emerald-400 dark:border-gray-700'
                }`}
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible((prev) => !prev)}
                aria-label={isPasswordVisible ? '비밀번호 숨기기' : '비밀번호 보이기'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
              >
                <EyeIcon isVisible={isPasswordVisible} className="h-5 w-5" />
              </button>
            </div>
            {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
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
              disabled={!password.trim() || isSubmitting}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              {isSubmitting ? '확인 중...' : '입장하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
