import { api } from './api';
import type { ApiResponse } from '../types/auth';

export interface ChatAnswerPayload {
  question: string;
}

export interface ChatSource {
  documentId: string;
  chunkIndex: number;
  similarity: number;
}

export interface ChatAnswerData {
  answer: string;
  sources: ChatSource[];
}

/**
 * Call POST /chat/answer to get answer and source citations for a query
 */
export async function askChatQuestionApi(
  payload: ChatAnswerPayload
): Promise<ApiResponse<ChatAnswerData>> {
  return api.post<ApiResponse<ChatAnswerData>>('/chat/answer', payload);
}
