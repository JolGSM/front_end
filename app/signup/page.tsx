/*회원가입 — DataGSM OAuth 하나로 로그인/가입이 통합되어 있어 별도 화면 없이 로그인으로 이동*/

'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SignupPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/login');
  }, [router]);

  return null;
}
