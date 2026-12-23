// 설정 페이지의 카드 하나 (제목 + 우측 헤더 액션 + 내용)

import { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({ title, description, headerAction, children }: Props) {
  return (
    <section className="rounded-2xl bg-gray-100 p-5 dark:bg-gray-800/60">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <h3 className="font-bold text-gray-900 dark:text-gray-100">{title}</h3>
          {description && <p className="mt-0.5 text-sm text-gray-400">{description}</p>}
        </div>
        {headerAction}
      </div>
      {children}
    </section>
  );
}
