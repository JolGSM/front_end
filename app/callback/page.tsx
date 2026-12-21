/*OAuth 콜백 — DataGSM 로그인 후 돌아오는 redirect_uri. code를 받아 토큰으로 교환*/

'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { completeOAuthLogin } from '@/lib/api/auth';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get('code');
  const [loginError, setLoginError] = useState<string | null>(null);
  const error = code ? loginError : '인증 코드가 없습니다.';
  // 인증 코드는 한 번만 쓸 수 있어서, 개발 모드에서 effect가 두 번 실행돼도 교환은 한 번만
  const startedRef = useRef(false);

  useEffect(() => {
    if (!code || startedRef.current) return;
    startedRef.current = true;
    completeOAuthLogin(code)
      .then((next) => router.replace(next))
      .catch(() => setLoginError('로그인에 실패했습니다. 다시 시도해주세요.'));
  }, [code, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-950">
      <p className="text-sm text-gray-500 dark:text-gray-400">{error ?? '로그인 처리 중...'}</p>
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense>
      <CallbackContent />
    </Suspense>
  );
}
