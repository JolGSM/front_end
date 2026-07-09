/*OAuth 콜백 — DataGSM 로그인 후 돌아오는 redirect_uri. code를 받아 토큰으로 교환*/

'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { completeOAuthLogin } from '@/lib/api/auth';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      setError('인증 코드가 없습니다.');
      return;
    }

    completeOAuthLogin(code)
      .then(() => router.replace('/dashboard'))
      .catch(() => setError('로그인에 실패했습니다. 다시 시도해주세요.'));
  }, [searchParams, router]);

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
