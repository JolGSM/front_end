// app/layout.tsx
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';

// 다크 모드 클래스를 React가 붙이기 전에 먼저 적용해서 라이트→다크 깜빡임(FOUC) 방지
const themeInitScript = `
  try {
    if (localStorage.getItem('theme') === 'dark') {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-white font-sans antialiased dark:bg-gray-950 dark:text-gray-100">
        {/* beforeInteractive: 페이지 그리기 전에 서버 HTML에 바로 넣어 실행 (React 렌더 밖이라 script 경고 없음) */}
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}