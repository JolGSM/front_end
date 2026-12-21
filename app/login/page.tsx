/*로그인 — DataGSM OAuth로 리다이렉트*/
// ?next= : 로그인 후 돌아갈 화면 (proxy.ts가 붙여 줌) / ?expired=1 : 로그인이 풀려서 온 경우 / ?error= : 로그인 시작 실패

'use client';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { startOAuthLogin } from '@/lib/api/auth';
import { Logo } from '@/components/common/Logo';

function LoginContent() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next');
  const [isLoading, setIsLoading] = useState(false);

  const notice = searchParams.get('error')
    ? '로그인 서버에 연결하지 못했습니다. 잠시 후 다시 시도해주세요.'
    : searchParams.get('expired')
      ? '로그인이 만료되었습니다. 다시 로그인해주세요.'
      : null;

  const handleLogin = () => {
    setIsLoading(true);
    startOAuthLogin(next);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-white px-4 dark:bg-gray-950">
      <Logo className="h-10" />

      <div className="flex flex-col items-center gap-3">
        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="min-h-11 rounded-full bg-emerald-500 px-8 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          {isLoading ? '이동 중...' : 'DataGSM으로 로그인'}
        </button>
        {notice && (
          <p role="alert" className="text-center text-sm text-red-500">
            {notice}
          </p>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginContent />
    </Suspense>
  );
}
