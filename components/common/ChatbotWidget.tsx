// 오른쪽 아래 챗봇 버튼 — 누르면 작은 대화창이 열리고, ✕를 누르면(또는 Esc) 다시 버튼으로 돌아감
// 대화 내용은 창을 닫았다 열어도 유지되지만 새로고침하면 사라짐(저장하지 않음)
// 로그인 전 화면과, 화면 오른쪽 아래를 이미 쓰는 화면(학습 세션, 스터디룸 방 안)에서는 숨김

'use client';
import { FormEvent, useEffect, useId, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChatbotMessage, sendChatbotMessage } from '@/lib/api/chatbot';

const HIDDEN_PREFIXES = ['/login', '/signup', '/callback', '/auth', '/session', '/study-room/'];

const WELCOME: ChatbotMessage = {
  id: 'welcome',
  role: 'bot',
  text: '안녕하세요! JolGSM 챗봇이에요. 공부 계획이나 앱 사용법에 대해 물어보세요.',
};

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-6 w-6" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8M8 14h5m-9 6 2.6-2.6A2 2 0 0 1 8 17h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14Z" />
    </svg>
  );
}

export function ChatbotWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatbotMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // '/study-room/'처럼 /로 끝나면 그 아래 화면만(로비는 보임), 아니면 그 화면과 하위 화면
  const isHidden = HIDDEN_PREFIXES.some((p) =>
    p.endsWith('/') ? pathname.startsWith(p) : pathname === p || pathname.startsWith(`${p}/`)
  );

  // 열면 입력칸에 포커스, 새 메시지가 오면 맨 아래로
  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages, isSending, isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;
    const userMessage: ChatbotMessage = { id: crypto.randomUUID(), role: 'user', text };
    const history = messages;
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsSending(true);
    try {
      const reply = await sendChatbotMessage(text, history);
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'bot', text: reply }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : '답변을 받지 못했어요. 잠시 후 다시 시도해 주세요.';
      setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'bot', text: message }]);
    } finally {
      setIsSending(false);
    }
  };

  if (isHidden) return null;

  if (!isOpen) {
    return (
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(true)}
        aria-label="챗봇 열기"
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg transition hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 sm:bottom-6 sm:right-6"
      >
        <ChatIcon />
      </button>
    );
  }

  return (
    <section
      role="dialog"
      aria-labelledby={titleId}
      onKeyDown={(e) => e.key === 'Escape' && close()}
      className="fixed inset-x-3 bottom-3 z-40 flex h-[min(520px,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[360px] dark:border-gray-700 dark:bg-gray-900"
    >
      <header className="flex items-center gap-2 border-b border-gray-100 py-1 pl-4 pr-1 dark:border-gray-800">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <ChatIcon />
        </span>
        <h2 id={titleId} className="flex-1 text-sm font-semibold text-gray-800 dark:text-gray-100">
          JolGSM 챗봇
        </h2>
        <button
          onClick={close}
          aria-label="챗봇 닫기"
          className="flex h-11 w-11 items-center justify-center rounded-full text-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
        >
          ✕
        </button>
      </header>

      <div ref={listRef} aria-live="polite" className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
        {messages.map((m) => (
          <p
            key={m.id}
            className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${
              m.role === 'user'
                ? 'self-end rounded-br-md bg-emerald-500 text-white'
                : 'self-start rounded-bl-md bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100'
            }`}
          >
            {m.text}
          </p>
        ))}
        {isSending && (
          <p className="self-start rounded-2xl rounded-bl-md bg-gray-100 px-3 py-2 text-sm text-gray-400 dark:bg-gray-800">
            답변을 작성하는 중...
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-gray-100 p-3 dark:border-gray-800">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="메시지를 입력하세요"
          aria-label="챗봇에게 보낼 메시지"
          maxLength={1000}
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 text-sm outline-none focus:border-emerald-400 dark:border-gray-700 dark:bg-gray-800"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="min-h-11 rounded-xl bg-emerald-500 px-4 text-sm font-medium text-white hover:bg-emerald-600 disabled:opacity-50"
        >
          전송
        </button>
      </form>
    </section>
  );
}
