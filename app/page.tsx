/*루트(/) — 로그인 상태면 대시보드, 아니면 로그인 화면으로 보냄*/

'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isLoggedIn } from '@/lib/auth/token-storage';

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace(isLoggedIn() ? '/dashboard' : '/login');
  }, [router]);

  return null;
}
