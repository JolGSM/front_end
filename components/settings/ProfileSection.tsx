// 프로필 카드 (아바타 이니셜 + 이름/이메일 + 편집 버튼)

interface Props {
  name: string;
  email: string;
}

export function ProfileSection({ name, email }: Props) {
  return (
    <section className="flex items-center justify-between rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
          {name.slice(0, 1)}
        </div>
        <div>
          <p className="font-semibold text-gray-900 dark:text-gray-100">{name}</p>
          <p className="text-sm text-gray-400">{email}</p>
        </div>
      </div>

      {/* ⚠️ 프로필 수정 API 연동 전까지 스텁 */}
      <button
        onClick={() => console.log('프로필 편집')}
        className="rounded-full border border-gray-200 px-4 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-700"
      >
        편집
      </button>
    </section>
  );
}
