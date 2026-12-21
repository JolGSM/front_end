// 차단 URL API — back_end/block-service/app/routers/block_rules.py

import { apiClient } from './client';

export interface BlockRule {
  id: string;
  urlPattern: string;
  isActive: boolean;
}

interface BlockRuleResponse {
  rule_id: number;
  user_id: number;
  url_pattern: string;
  is_active: boolean;
  created_at: string;
}

function toBlockRule(res: BlockRuleResponse): BlockRule {
  return { id: String(res.rule_id), urlPattern: res.url_pattern, isActive: res.is_active };
}

// 8.2 목록
export async function fetchBlockRules(): Promise<BlockRule[]> {
  return (await apiClient<BlockRuleResponse[]>('/block-rules')).map(toBlockRule);
}

// 8.1 등록
export async function createBlockRule(urlPattern: string): Promise<BlockRule> {
  const res = await apiClient<BlockRuleResponse>('/block-rules', {
    method: 'POST',
    body: JSON.stringify({ url_pattern: urlPattern }),
  });
  return toBlockRule(res);
}

// 8.3 수정 (수정할 필드만)
export async function updateBlockRule(
  ruleId: string,
  patch: { urlPattern?: string; isActive?: boolean }
): Promise<BlockRule> {
  const res = await apiClient<BlockRuleResponse>(`/block-rules/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      ...(patch.urlPattern !== undefined && { url_pattern: patch.urlPattern }),
      ...(patch.isActive !== undefined && { is_active: patch.isActive }),
    }),
  });
  return toBlockRule(res);
}

// 8.4 삭제
export async function deleteBlockRule(ruleId: string): Promise<void> {
  await apiClient(`/block-rules/${ruleId}`, { method: 'DELETE' });
}
