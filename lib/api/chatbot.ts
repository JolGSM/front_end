// 챗봇 대화 API
// ⚠️ 백엔드(ai-service)에 아직 챗봇 대화 API가 없음 — 지금 있는 LLM API는 피드백(/ai/llm/feedback/*)뿐
// API가 생기면 이 함수 안만 실제 호출로 바꾸면 됨 (예: apiClient('/ai/llm/chat', { method: 'POST', body: ... }))

export interface ChatbotMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
}

export class ChatbotUnavailableError extends Error {
  constructor() {
    super('챗봇 서버가 아직 연결되지 않았어요. 백엔드에 챗봇 API가 생기면 답변할 수 있어요.');
    this.name = 'ChatbotUnavailableError';
  }
}

// history: 지금까지의 대화(맥락), message: 방금 보낸 질문 → 챗봇 답변 텍스트
export async function sendChatbotMessage(message: string, history: ChatbotMessage[]): Promise<string> {
  void message;
  void history;
  throw new ChatbotUnavailableError();
}
