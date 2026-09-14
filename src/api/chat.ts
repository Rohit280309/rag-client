import { api } from './api';
import type { ApiResponse } from '../types/auth';

export interface ChatDocumentItem {
  chatId: string;
  documentId: string;
  createdAt: string;
  document?: {
    id: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    status: string;
    embeddingStatus: string;
    createdAt?: string;
  };
}

export interface MessageItem {
  id: string;
  chatId: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: ChatSource[];
  createdAt: string;
}

export interface ChatItem {
  id: string;
  userId: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
  documents: ChatDocumentItem[];
  messages?: MessageItem[];
}

export interface ChatAnswerPayload {
  question: string;
  chatId?: string;
  documentId?: string;
}

export interface ChatSource {
  documentId: string;
  chunkIndex: number;
  similarity: number;
}

export interface ChatAnswerData {
  chatId: string;
  answer: string;
  sources: ChatSource[];
  userMessage?: MessageItem;
  assistantMessage?: MessageItem;
}

export async function getChatsApi(): Promise<ApiResponse<ChatItem[]>> {
  return api.get<ApiResponse<ChatItem[]>>('/chat');
}

export async function getChatDetailsApi(chatId: string): Promise<ApiResponse<ChatItem>> {
  return api.get<ApiResponse<ChatItem>>(`/chat/${chatId}`);
}

export async function createChatApi(payload?: {
  title?: string;
  documentId?: string;
}): Promise<ApiResponse<ChatItem>> {
  return api.post<ApiResponse<ChatItem>>('/chat', payload || {});
}

export async function deleteChatApi(chatId: string): Promise<ApiResponse<{ success: boolean }>> {
  return api.delete<ApiResponse<{ success: boolean }>>(`/chat/${chatId}`);
}

export async function attachDocumentToChatApi(
  chatId: string,
  documentId: string
): Promise<ApiResponse<any>> {
  return api.post<ApiResponse<any>>(`/chat/${chatId}/documents`, { documentId });
}

export async function detachDocumentFromChatApi(
  chatId: string,
  documentId: string
): Promise<ApiResponse<{ success: boolean }>> {
  return api.delete<ApiResponse<{ success: boolean }>>(`/chat/${chatId}/documents/${documentId}`);
}

export async function askChatQuestionApi(
  payload: ChatAnswerPayload
): Promise<ApiResponse<ChatAnswerData>> {
  return api.post<ApiResponse<ChatAnswerData>>('/chat/answer', payload);
}
