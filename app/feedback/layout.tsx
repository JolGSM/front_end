import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'AI 피드백' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
