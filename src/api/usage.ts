import { api } from './api';
import type { ApiResponse } from '../types/auth';

export type TokenOperation =
  | 'EMBED_DOCUMENT'
  | 'EMBED_QUERY'
  | 'QUERY_REWRITE'
  | 'CHAT_GENERATION';

export type CacheHitType = 'MISS' | 'EXACT' | 'SEMANTIC';

export interface UsageBreakdownItem {
  operation: TokenOperation;
  requestCount: number;
  promptTokens: number;
  candidatesTokens: number;
  thoughtsTokens: number;
  cachedTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export interface UsageRecentLog {
  id: string;
  operation: TokenOperation;
  model: string;
  cacheHit: CacheHitType;
  promptTokens: number;
  candidatesTokens: number;
  thoughtsTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  chatId: string | null;
  documentId: string | null;
  createdAt: string;
}

export interface UsageSummaryData {
  period: {
    from: string;
    to: string;
  };
  totals: {
    requestCount: number;
    promptTokens: number;
    candidatesTokens: number;
    thoughtsTokens: number;
    cachedTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
  };
  byOperation: UsageBreakdownItem[];
  byModel: Array<{
    model: string;
    requestCount: number;
    promptTokens: number;
    candidatesTokens: number;
    thoughtsTokens: number;
    cachedTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
  }>;
  cacheStats: {
    miss: number;
    exact: number;
    semantic: number;
  };
  recentLogs: UsageRecentLog[];
}

export async function getUsageSummaryApi(days = 30): Promise<ApiResponse<UsageSummaryData>> {
  return api.get<ApiResponse<UsageSummaryData>>(`/usage?days=${days}`);
}
