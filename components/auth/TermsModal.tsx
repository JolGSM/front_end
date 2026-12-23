'use client';

// 이용약관 작은 창 — 로그인 화면의 "이용약관"을 누르면 열림. ✕·확인·바깥 클릭·Esc로 닫힘
// 내용은 lib/content/terms.ts

import { useEffect, useId, useRef } from 'react';
import { TERMS_ARTICLES, TERMS_EFFECTIVE_DATE } from '@/lib/content/terms';

interface Props {
  onClose: () => void;
}

export function TermsModal({ onClose }: Props) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  // 열리면 닫기 버튼에 포커스, Esc로 닫기, 뒤 화면 스크롤 막기
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
      <button type="button" aria-label="이용약관 닫기" tabIndex={-1} className="absolute inset-0 cursor-default bg-black/40" onClick={onClose} />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[min(640px,100%)] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-gray-900"
      >
        <header className="flex items-start justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 id={titleId} className="text-lg font-bold text-gray-900 dark:text-gray-100">
              JolGSM 이용약관
            </h2>
            <p className="mt-0.5 text-xs text-gray-400">시행일 {TERMS_EFFECTIVE_DATE}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-200 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
          {TERMS_ARTICLES.map((article) => (
            <article key={article.title} className="mb-5 last:mb-0">
              <h3 className="mb-1.5 font-semibold text-gray-900 dark:text-gray-100">{article.title}</h3>
              {article.paragraphs.map((p) => (
                <p key={p} className="mb-1 last:mb-0">
                  {p}
                </p>
              ))}
            </article>
          ))}
          <p className="mt-6 border-t border-gray-200 pt-3 text-xs text-gray-400 dark:border-gray-800">
            부칙: 이 약관은 {TERMS_EFFECTIVE_DATE}부터 시행합니다.
          </p>
        </div>

        <footer className="border-t border-gray-200 px-5 py-3 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 w-full rounded-xl bg-emerald-500 text-sm font-medium text-white hover:bg-emerald-600"
          >
            확인
          </button>
        </footer>
      </section>
    </div>
  );
}
