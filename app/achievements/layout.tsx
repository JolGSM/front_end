import type { Metadata } from 'next';

export const metadata: Metadata = { title: '성취' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
