// 좌측 네비게이션 (이름은 Header지만 실제로는 사이드바 UI)
// 모든 페이지 공통으로 쓰는 메뉴

'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from './Logo';

const menuItems = [
  { label: '대시보드', href: '/dashboard' },
  { label: '캘린더', href: '/calendar' },
  { label: '학습 세션', href: '/session' },
  { label: '스터디룸', href: '/study-room' },
  { label: '피드백', href: '/feedback' },
  { label: '통계', href: '/stats' },
  { label: '프로필', href: '/profile' },
  { label: '성취', href: '/achievements' },
  { label: '친구', href: '/friends' }
];

export function Header() {
  const pathname = usePathname();

  return (
    <aside className="w-60 shrink-0 min-h-screen border-r border-gray-100 flex flex-col justify-between py-6 px-4 bg-[#FCFCFC] dark:border-gray-800 dark:bg-gray-900">
      <div>
        <h1 className="px-2 mb-8"><Logo /></h1>
        <nav className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 rounded-lg text-sm ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-600 font-medium dark:bg-emerald-500/10'
                    : 'text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <Link
        href="/settings"
        className={`px-3 py-2 rounded-lg text-sm ${
          pathname === '/settings'
            ? 'bg-emerald-50 text-emerald-600 font-medium dark:bg-emerald-500/10'
            : 'text-gray-500 hover:bg-gray-50 dark:text-gray-400 dark:hover:bg-gray-800'
        }`}
      >
        설정
      </Link>
    </aside>
  );
}