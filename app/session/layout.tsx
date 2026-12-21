import type { Metadata } from 'next';

export const metadata: Metadata = { title: '학습 세션' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
