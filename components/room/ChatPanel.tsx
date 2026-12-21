// 스터디룸 우측 실시간 채팅 패널 (WebSocket chat:send / chat:receive)

'use client';
import { FormEvent, useState } from 'react';
import { ChatMessage } from '@/types/room';

interface Props {
  messages: ChatMessage[];
  selfUserId: string;
  onSendMessage: (message: string) => void;
}

export function ChatPanel({ messages, selfUserId, onSendMessage }: Props) {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onSendMessage(draft.trim());
    setDraft('');
  };

  return (
    <aside className="flex h-[40dvh] w-full shrink-0 flex-col border-t border-gray-100 p-4 lg:h-auto lg:w-80 lg:border-t-0 lg:border-l dark:border-gray-800">
      <h3 className="mb-3 text-sm font-bold text-gray-700 dark:text-gray-200">채팅</h3>

      <div className="flex flex-1 flex-col gap-2 overflow-y-auto">
        {messages.map((msg) => {
          const isSelf = msg.userId === selfUserId;
          return (
            <div key={msg.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
              {!isSelf && <span className="mb-0.5 text-xs text-gray-400">{msg.nickname}</span>}
              <span
                className={`max-w-[85%] rounded-xl px-3 py-1.5 text-sm ${
                  isSelf ? 'bg-emerald-500 text-white' : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200'
                }`}
              >
                {msg.message}
              </span>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="메시지 입력..."
          aria-label="채팅 메시지 입력"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-emerald-400 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
        />
        <button
          type="submit"
          className="min-h-11 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-600"
        >
          전송
        </button>
      </form>
    </aside>
  );
}
