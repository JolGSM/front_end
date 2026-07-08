// 프로필 카드 (아바타 이니셜 + 이름/이메일)

interface Props {
  name: string;
  email: string;
}

export function ProfileSection({ name, email }: Props) {
  return (
    <section className="flex items-center gap-3 rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-300 font-medium text-gray-600 dark:bg-gray-600 dark:text-gray-200">
        {name.slice(0, 1)}
      </div>
      <div>
        <p className="font-semibold text-gray-900 dark:text-gray-100">{name}</p>
        <p className="text-sm text-gray-400">{email}</p>
      </div>
    </section>
  );
}
