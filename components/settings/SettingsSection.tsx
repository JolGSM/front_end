// 설정 페이지의 카드 하나 (제목 + 우측 헤더 액션 + 내용)

import { ReactNode } from 'react';

interface Props {
  title: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({ title, headerAction, children }: Props) {
  return (
    <section className="rounded-2xl bg-gray-50 p-5 dark:bg-gray-800/60">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-gray-900 dark:text-gray-100">{title}</h3>
        {headerAction}
      </div>
      {children}
    </section>
  );
}
