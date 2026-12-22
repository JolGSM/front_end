// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';
import { AlarmCenter } from '@/components/common/AlarmCenter';
import { ChatbotWidget } from '@/components/common/ChatbotWidget';

// 다크 모드 클래스를 React가 붙이기 전에 먼저 적용해서 라이트→다크 깜빡임(FOUC) 방지
// 설정에서 고른 값이 없으면 기기(OS·브라우저)의 다크 모드 설정을 따름
const themeInitScript = `
  try {
    var saved = localStorage.getItem('theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
`;

// 탭 제목: 각 화면의 layout.tsx가 정한 제목 + " | JolGSM"
export const metadata: Metadata = {
  title: { default: 'JolGSM', template: '%s | JolGSM' },
  description: '계획하고, 집중하고, 함께 공부하는 GSM 학습 관리',
  applicationName: 'JolGSM',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#030712' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-white font-sans antialiased dark:bg-gray-950 dark:text-gray-100">
        {/* beforeInteractive: 페이지 그리기 전에 서버 HTML에 바로 넣어 실행 (React 렌더 밖이라 script 경고 없음) */}
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <Providers>
          {children}
          <AlarmCenter />
          <ChatbotWidget />
        </Providers>
      </body>
    </html>
  );
}