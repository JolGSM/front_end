// 없는 주소로 들어왔을 때 (기본 영어 404 화면 대신)
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: '페이지를 찾을 수 없습니다' };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-gray-950">
      <p className="text-5xl font-bold text-emerald-500">404</p>
      <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">페이지를 찾을 수 없습니다</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">주소가 잘못되었거나 삭제된 페이지입니다.</p>
      <Link
        href="/dashboard"
        className="mt-2 inline-flex min-h-11 items-center rounded-full bg-emerald-500 px-6 text-sm font-medium text-white hover:bg-emerald-600"
      >
        대시보드로 가기
      </Link>
    </main>
  );
}
