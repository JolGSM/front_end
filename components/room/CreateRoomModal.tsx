// "스터디룸 만들기" 모달 폼
// 공개/비공개에 따라 비밀번호 입력칸을 조건부로 보여줌 — 비공개일 때만 필수로 받음

'use client';
import { FormEvent, KeyboardEvent, useState } from 'react';
import { SettingToggleRow } from '@/components/settings/SettingToggleRow';
import { EyeIcon } from '@/components/common/EyeIcon';
import { RoomIconPicker } from '@/components/room/RoomIconPicker';
import { MAX_ROOM_PARTICIPANTS, RoomCreateInput } from '@/types/room';

interface Props {
  friendPool: string[];
  onClose: () => void;
  onCreate: (input: RoomCreateInput) => void;
}

const VISIBILITIES: Array<'공개' | '비공개'> = ['공개', '비공개'];

export function CreateRoomModal({ friendPool, onClose, onCreate }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🎙️');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'공개' | '비공개'>('비공개');
  const [maxParticipants, setMaxParticipants] = useState(`${MAX_ROOM_PARTICIPANTS}명`);
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [invitedFriends, setInvitedFriends] = useState<string[]>([]);
  const [friendQuery, setFriendQuery] = useState('');
  const [cameraRequired, setCameraRequired] = useState(true);
  const [focusStatusShared, setFocusStatusShared] = useState(true);

  const isPrivate = visibility === '비공개';
  const maxParticipantsNumber = Number.parseInt(maxParticipants, 10);
  const isOverCapacity = !Number.isNaN(maxParticipantsNumber) && maxParticipantsNumber > MAX_ROOM_PARTICIPANTS;
  const canSubmit = !!name.trim() && (!isPrivate || !!password.trim()) && !isOverCapacity;

  const friendSuggestions = friendQuery.trim()
    ? friendPool.filter((f) => !invitedFriends.includes(f) && f.includes(friendQuery.trim()))
    : [];

  const handleAddFriend = (nickname: string) => {
    setInvitedFriends((prev) => (prev.includes(nickname) ? prev : [...prev, nickname]));
    setFriendQuery('');
  };

  const handleRemoveFriend = (nickname: string) => {
    setInvitedFriends((prev) => prev.filter((f) => f !== nickname));
  };

  const handleFriendKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (friendSuggestions.length > 0) handleAddFriend(friendSuggestions[0]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onCreate({
      name: name.trim(),
      icon,
      description: description.trim(),
      visibility,
      maxParticipants: maxParticipants.trim() || '8명',
      password: isPrivate ? password : '',
      invitedFriends,
      cameraRequired,
      focusStatusShared,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 px-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 dark:bg-gray-900">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold dark:text-gray-100">스터디룸 만들기</h3>
            <p className="text-sm text-gray-400">함께 공부할 사람들을 위한 화상 스터디룸을 만드세요</p>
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
          <div className="flex gap-3">
            <RoomIconPicker icon={icon} onChange={setIcon} />
            <div className="flex-1">
              <label className="mb-1 block text-sm text-gray-500">룸 이름</label>
              <input aria-label="룸 이름"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 수능 D-150 스터디"
                autoFocus
                required
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm text-gray-500">한 줄 소개</label>
            <input aria-label="한 줄 소개"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="함께 집중하는 수능 대비 스터디"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-sm text-gray-500">공개 설정</label>
              <div className="flex gap-2">
                {VISIBILITIES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={`flex-1 rounded-xl border px-3 py-2 text-sm ${
                      visibility === v
                        ? 'border-emerald-400 bg-emerald-50 font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
                        : 'border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-sm text-gray-500">최대 인원</label>
              <input aria-label="최대 인원"
                type="text"
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                placeholder={`예: ${MAX_ROOM_PARTICIPANTS}명`}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none dark:bg-gray-800 dark:text-gray-100 ${
                  isOverCapacity
                    ? 'border-red-300 focus:border-red-400 dark:border-red-800'
                    : 'border-gray-300 focus:border-emerald-400 dark:border-gray-700'
                }`}
              />
              {isOverCapacity && (
                <p className="mt-1 text-xs text-red-500">최대 {MAX_ROOM_PARTICIPANTS}명까지만 만들 수 있어요</p>
              )}
            </div>
          </div>

          {/* 비공개를 선택했을 때만 비밀번호를 받음 — 공개일 때는 아예 안 보이고 required도 아님 */}
          {isPrivate && (
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
              <p className="mb-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">🔒 입장 비밀번호</p>
              <div className="relative">
                <input
                  type={isPasswordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  aria-label="방 입장 비밀번호"
                  required={isPrivate}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 pr-10 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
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
              <p className="mt-2 text-xs text-emerald-700/70 dark:text-emerald-400/70">
                비밀번호는 해시로 암호화되어 저장되며, 원문은 서버에 저장되지 않습니다
              </p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm text-gray-500">친구 초대</label>
            <div className="relative">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-300 px-3 py-2 dark:border-gray-700">
                {invitedFriends.map((friend) => (
                  <span
                    key={friend}
                    className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                  >
                    {friend}
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(friend)}
                      aria-label={`${friend} 제거`}
                      className="hover:text-emerald-800 dark:hover:text-emerald-300"
                    >
                      ✕
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  value={friendQuery}
                  onChange={(e) => setFriendQuery(e.target.value)}
                  onKeyDown={handleFriendKeyDown}
                  placeholder="+ 친구 검색해서 추가..."
                  aria-label="초대할 친구 검색"
                  className="min-w-[8rem] flex-1 bg-transparent text-sm focus:outline-none dark:text-gray-100"
                />
              </div>
              {friendSuggestions.length > 0 && (
                <div className="absolute z-10 mt-1 w-full rounded-xl border border-gray-300 bg-white p-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
                  {friendSuggestions.map((friend) => (
                    <button
                      key={friend}
                      type="button"
                      onClick={() => handleAddFriend(friend)}
                      className="w-full rounded-lg px-3 py-1.5 text-left text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      {friend}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
            <SettingToggleRow
              label="카메라 필수"
              description="입장 시 카메라를 반드시 켜야 합니다"
              checked={cameraRequired}
              onChange={setCameraRequired}
            />
            <SettingToggleRow
              label="집중 상태 공유"
              description="CV 감지 결과를 참여자에게 표시"
              checked={focusStatusShared}
              onChange={setFocusStatusShared}
            />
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
              disabled={!canSubmit}
              className="flex-1 rounded-xl bg-emerald-500 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
            >
              룸 생성하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
