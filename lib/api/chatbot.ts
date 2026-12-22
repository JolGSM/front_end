// 챗봇 대화 API — POST /ai/llm/chat (ai-service 가 사용법 챗봇 서버를 대신 호출)

import { apiClient } from './client';

export interface ChatbotMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  failed?: boolean; // 오류 안내 말풍선 — 다음 질문의 맥락에서 뺌
}

// history: 지금까지의 대화(맥락), message: 방금 보낸 질문 → 챗봇 답변 텍스트
export async function sendChatbotMessage(message: string, history: ChatbotMessage[]): Promise<string> {
  const turns = history
    .filter((m) => m.id !== 'welcome' && !m.failed)
    .slice(-10)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 1000) }));
  const data = await apiClient<{ answer: string }>('/ai/llm/chat', {
    method: 'POST',
    body: JSON.stringify({ message, history: turns }),
  });
  return data.answer;
}
