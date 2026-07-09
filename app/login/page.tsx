/*로그인 — DataGSM OAuth로 리다이렉트*/

'use client';
import { useState } from 'react';
import { startOAuthLogin } from '@/lib/api/auth';
import { Logo } from '@/components/common/Logo';

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await startOAuthLogin();
    } catch {
      setError('로그인 페이지로 이동하지 못했습니다. 잠시 후 다시 시도해주세요.');
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-white dark:bg-gray-950">
      <Logo className="h-10" />

      <div className="flex flex-col items-center gap-3">
        <button
          onClick={handleLogin}
          disabled={isLoading}
          className="rounded-full bg-emerald-500 px-8 py-3 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          {isLoading ? '이동 중...' : 'DataGSM으로 로그인'}
        </button>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    </div>
  );
}
