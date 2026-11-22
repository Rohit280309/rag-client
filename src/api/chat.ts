import { api, API_BASE, TOKEN_STORAGE_KEY } from './api';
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
  documentIds?: string[];
  timeZone?: string;
}

export interface ChatSource {
  documentId: string;
  fileName?: string;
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
  const timeZone = payload.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  return api.post<ApiResponse<ChatAnswerData>>('/chat/answer', { ...payload, timeZone }, {
    headers: { 'x-user-timezone': timeZone },
  });
}

export interface StreamCallbacks {
  onMeta?: (meta: { chatId: string; userMessage?: MessageItem }) => void;
  onSources?: (sources: ChatSource[]) => void;
  onChunk: (chunkText: string) => void;
  onDone?: () => void;
  onError?: (error: string) => void;
  signal?: AbortSignal;
}

export async function askChatQuestionStreamApi(
  payload: ChatAnswerPayload,
  callbacks: StreamCallbacks
): Promise<void> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const timeZone = payload.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const response = await fetch(`${API_BASE}/chat/answer-stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-timezone': timeZone,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ ...payload, timeZone }),
    signal: callbacks.signal,
  });

  if (!response.ok) {
    let errorMsg = `Stream request failed with status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.message) errorMsg = errJson.message;
    } catch {
      // ignore
    }
    callbacks.onError?.(errorMsg);
    throw new Error(errorMsg);
  }

  if (!response.body) {
    throw new Error('ReadableStream not supported by response');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.slice(6);
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.type === 'chunk' && parsed.text) {
              callbacks.onChunk(parsed.text);
            } else if (parsed.type === 'meta') {
              callbacks.onMeta?.(parsed);
            } else if (parsed.type === 'sources' && parsed.sources) {
              callbacks.onSources?.(parsed.sources);
            } else if (parsed.type === 'done') {
              callbacks.onDone?.();
            } else if (parsed.type === 'error') {
              callbacks.onError?.(parsed.message || 'Stream error');
            }
          } catch {
            // ignore malformed line
          }
        }
      }
    }

    if (buffer.trim().startsWith('data: ')) {
      const jsonStr = buffer.trim().slice(6);
      try {
        const parsed = JSON.parse(jsonStr);
        if (parsed.type === 'chunk' && parsed.text) {
          callbacks.onChunk(parsed.text);
        } else if (parsed.type === 'meta') {
          callbacks.onMeta?.(parsed);
        } else if (parsed.type === 'sources' && parsed.sources) {
          callbacks.onSources?.(parsed.sources);
        }
      } catch {
        // ignore
      }
    }

    callbacks.onDone?.();
  } catch (err: any) {
    if (err.name === 'AbortError') {
      callbacks.onDone?.();
      return;
    }
    callbacks.onError?.(err?.message || 'Streaming failed');
    throw err;
  }
}
