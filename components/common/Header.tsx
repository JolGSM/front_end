// 공통 메뉴 (이름은 Header지만 실제로는 사이드바 UI)
// - 넓은 화면(md 이상, 768px~): 왼쪽 사이드바
// - 좁은 화면: 위쪽 바(☰ 메뉴 버튼 + 로고 + 화면 제목) → 누르면 왼쪽에서 메뉴가 열림
// 링크 프리페치: 화면에 보이는 링크를 전부 미리 받아오면 요청이 수십 개 나가서 끄고,
// 마우스를 올리거나 포커스할 때만 그 링크 하나를 미리 받아옴
// "스터디룸" 옆 빨간 숫자 = 받은 초대 개수 (hooks/useRoomInviteCount.ts)

'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { useRoomInviteCount } from '@/hooks/useRoomInviteCount';

const menuItems = [
  { label: '대시보드', href: '/dashboard' },
  { label: '캘린더', href: '/calendar' },
  { label: '학습 세션', href: '/session' },
  { label: '스터디룸', href: '/study-room' },
  { label: '피드백', href: '/feedback' },
  { label: '통계', href: '/stats' },
  { label: '프로필', href: '/profile' },
  { label: '성취', href: '/achievements' },
  { label: '친구', href: '/friends' },
];
const settingsItem = { label: '설정', href: '/settings' };

const isActivePath = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function NavLink({
  href,
  label,
  active,
  onNavigate,
  muted = false,
  badge = 0,
}: {
  href: string;
  label: string;
  active: boolean;
  onNavigate?: () => void;
  muted?: boolean;
  badge?: number;
}) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);
  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={prefetch}
      onFocus={prefetch}
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 text-sm ${
        active
          ? 'bg-emerald-50 font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400'
          : `${muted ? 'text-gray-500 dark:text-gray-400' : 'text-gray-600 dark:text-gray-300'} hover:bg-gray-50 dark:hover:bg-gray-800`
      }`}
    >
      {label}
      {badge > 0 && (
        <span
          aria-label={`받은 초대 ${badge}개`}
          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-semibold text-white"
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const currentTitle = [...menuItems, settingsItem].find((m) => isActivePath(pathname, m.href))?.label ?? '';
  const close = () => setIsMenuOpen(false);
  const inviteCount = useRoomInviteCount();

  // 메뉴가 열려 있을 때: Esc로 닫기 + 뒤 화면 스크롤 막기
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsMenuOpen(false);
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isMenuOpen]);

  const nav = (onNavigate?: () => void) => (
    <nav aria-label="주 메뉴" className="flex flex-col gap-1">
      {menuItems.map((item) => (
        <NavLink
          key={item.href}
          {...item}
          active={isActivePath(pathname, item.href)}
          onNavigate={onNavigate}
          badge={item.href === '/study-room' ? inviteCount : 0}
        />
      ))}
    </nav>
  );

  return (
    <>
      {/* 넓은 화면: 왼쪽 사이드바 */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col justify-between overflow-y-auto border-r border-gray-100 bg-[#FCFCFC] px-4 py-6 md:flex dark:border-gray-800 dark:bg-gray-900">
        <div>
          <div className="mb-8 px-2">
            <Logo />
          </div>
          {nav()}
        </div>
        <NavLink {...settingsItem} active={isActivePath(pathname, settingsItem.href)} muted />
      </aside>

      {/* 좁은 화면: 위쪽 바 */}
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-gray-100 bg-white/90 px-2 py-1.5 backdrop-blur md:hidden dark:border-gray-800 dark:bg-gray-950/90">
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-label={inviteCount > 0 ? `메뉴 열기 (받은 초대 ${inviteCount}개)` : '메뉴 열기'}
          aria-expanded={isMenuOpen}
          className="relative flex h-11 w-11 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
        >
          {inviteCount > 0 && (
            <span aria-hidden className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-gray-950" />
          )}
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Logo />
        <span className="ml-auto pr-2 text-sm font-semibold text-gray-700 dark:text-gray-200">{currentTitle}</span>
      </header>

      {/* 좁은 화면: 열리는 메뉴 */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="전체 메뉴">
          <button type="button" aria-label="메뉴 닫기" className="absolute inset-0 bg-black/30" onClick={close} />
          <div className="absolute inset-y-0 left-0 flex w-64 max-w-[80vw] flex-col justify-between overflow-y-auto bg-white px-4 py-4 shadow-xl dark:bg-gray-900">
            <div>
              <div className="mb-6 flex items-center justify-between px-2">
                <Logo />
                <button
                  type="button"
                  onClick={close}
                  aria-label="메뉴 닫기"
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                >
                  ✕
                </button>
              </div>
              {nav(close)}
            </div>
            <NavLink {...settingsItem} active={isActivePath(pathname, settingsItem.href)} onNavigate={close} muted />
          </div>
        </div>
      )}
    </>
  );
}
