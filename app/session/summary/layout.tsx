import type { Metadata } from 'next';

export const metadata: Metadata = { title: '세션 요약' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
