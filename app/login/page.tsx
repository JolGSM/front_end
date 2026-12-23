/*로그인 — DataGSM OAuth로 리다이렉트*/
// ?next= : 로그인 후 돌아갈 화면 (proxy.ts가 붙여 줌) / ?expired=1 : 로그인이 풀려서 온 경우 / ?error= : 로그인 시작 실패
// 로그인 버튼 아래 "이용약관"을 누르면 약관 창(TermsModal)이 열림

'use client';
import { Suspense, useCallback, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { startOAuthLogin } from '@/lib/api/auth';
import { Logo } from '@/components/common/Logo';
import { TermsModal } from '@/components/auth/TermsModal';

function LoginContent() {
  const searchParams = useSearchParams();
  const next = searchParams.get('next');
  const [isLoading, setIsLoading] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const closeTerms = useCallback(() => setIsTermsOpen(false), []);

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
        <p className="text-center text-xs text-gray-400">
          로그인하면 JolGSM{' '}
          <button
            type="button"
            onClick={() => setIsTermsOpen(true)}
            className="font-medium text-gray-600 underline underline-offset-2 hover:text-emerald-600 dark:text-gray-300 dark:hover:text-emerald-400"
          >
            이용약관
          </button>
          에 동의하는 것으로 봅니다.
        </p>
      </div>

      {isTermsOpen && <TermsModal onClose={closeTerms} />}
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
