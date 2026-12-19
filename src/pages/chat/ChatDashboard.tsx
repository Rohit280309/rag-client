import React, { useState, useEffect, useCallback } from 'react';
import { ChatHeader } from './components/ChatHeader';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatMain, type ChatMessage } from './components/ChatMain';
import { UsageDrawer } from './components/UsageDrawer';
import {
  getChatsApi,
  getChatDetailsApi,
  deleteChatApi,
  attachDocumentToChatApi,
  detachDocumentFromChatApi,
  askChatQuestionStreamApi,
  type ChatItem,
} from '../../api/chat';
import { getDocumentsApi, deleteDocumentApi } from '../../api/document';
import type { UploadedDocument, DocumentItem } from '../../types/document';

export const ChatDashboard: React.FC = () => {
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [attachedDocuments, setAttachedDocuments] = useState<UploadedDocument[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isUsageOpen, setIsUsageOpen] = useState(false);

  const fetchChats = useCallback(async (selectFirst = false) => {
    try {
      setIsLoadingChats(true);
      const res = await getChatsApi();
      if (res.success && res.data) {
        setChats(res.data);
        if (selectFirst && res.data.length > 0 && !currentChatId) {
          const firstChat = res.data[0];
          if (firstChat) {
            loadChatDetails(firstChat.id);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load chats:', err);
    } finally {
      setIsLoadingChats(false);
    }
  }, [currentChatId]);

  const fetchDocuments = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setIsLoadingDocuments(true);
      }
      const res = await getDocumentsApi();
      if (res.success && res.data) {
        setDocuments(res.data);
        setAttachedDocuments((prev) =>
          prev.map((attached) => {
            const fresh = res.data?.find((d) => d.id === attached.id);
            if (!fresh) return attached;
            return {
              ...attached,
              status: fresh.status,
              chunkCount: fresh.chunkCount,
            };
          })
        );
      }
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      if (!silent) {
        setIsLoadingDocuments(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchChats(true);
    fetchDocuments();
  }, []);

  const hasProcessingDocuments = documents.some(
    (doc) =>
      doc.status !== 'READY' &&
      doc.status !== 'FAILED' &&
      doc.embeddingStatus !== 'COMPLETED' &&
      doc.embeddingStatus !== 'FAILED'
  );

  useEffect(() => {
    if (!hasProcessingDocuments) return;

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        fetchDocuments(true);
      }
    }, 3000);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDocuments(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasProcessingDocuments, fetchDocuments]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen]);

  const loadChatDetails = async (chatId: string) => {
    try {
      setCurrentChatId(chatId);
      const res = await getChatDetailsApi(chatId);
      if (res.success && res.data) {
        const chat = res.data;

        // Map messages
        const mappedMessages: ChatMessage[] = (chat.messages || []).map((m) => ({
          id: m.id,
          role: m.role as 'user' | 'assistant',
          text: m.content,
          sources: m.sources,
        }));
        setMessages(mappedMessages);

        // Map attached documents
        const mappedDocs: UploadedDocument[] = (chat.documents || []).map((d) => ({
          id: d.documentId,
          name: d.document?.fileName || 'Document',
          size: d.document?.fileSize || 0,
          type: d.document?.mimeType || 'document',
          uploadedAt: d.createdAt ? new Date(d.createdAt) : new Date(),
          status: 'READY',
        }));
        setAttachedDocuments(mappedDocs);
      }
    } catch (err) {
      console.error('Failed to load chat details:', err);
    }
  };

  const handleSelectChat = (chatId: string) => {
    setIsSidebarOpen(false);
    if (chatId === currentChatId) return;
    loadChatDetails(chatId);
  };

  const handleNewChat = () => {
    setCurrentChatId(null);
    setMessages([]);
    setAttachedDocuments([]);
    setIsSidebarOpen(false);
  };

  const handleDeleteChat = async (chatId: string) => {
    try {
      await deleteChatApi(chatId);
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (currentChatId === chatId) {
        handleNewChat();
      }
    } catch (err) {
      console.error('Failed to delete chat:', err);
    }
  };

  const handleAttachDocument = async (doc: UploadedDocument) => {
    // If we're already in a chat, link it on the backend
    if (currentChatId) {
      try {
        await attachDocumentToChatApi(currentChatId, doc.id);
        fetchChats();
      } catch (err) {
        console.error('Failed to attach document to chat:', err);
      }
    }

    setAttachedDocuments((prev) => {
      if (prev.some((d) => d.id === doc.id)) return prev;
      return [...prev, doc];
    });

    fetchDocuments(true);
  };

  const handleAttachExistingDocument = (doc: DocumentItem) => {
    const uploadedDoc: UploadedDocument = {
      id: doc.id,
      name: doc.fileName,
      size: doc.fileSize,
      type: doc.mimeType,
      uploadedAt: new Date(doc.createdAt),
      status: doc.status,
      chunkCount: doc.chunkCount,
    };
    handleAttachDocument(uploadedDoc);
    setIsSidebarOpen(false);
  };

  const handleRemoveDocument = async (docId: string) => {
    if (currentChatId) {
      try {
        await detachDocumentFromChatApi(currentChatId, docId);
        fetchChats();
      } catch (err) {
        console.error('Failed to detach document from chat:', err);
      }
    }

    setAttachedDocuments((prev) => prev.filter((d) => d.id !== docId));
  };

  const handleDeleteDocument = async (docId: string) => {
    try {
      await deleteDocumentApi(docId);
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setAttachedDocuments((prev) => prev.filter((d) => d.id !== docId));
      fetchChats();
    } catch (err) {
      console.error('Failed to delete document:', err);
    }
  };

  const handleSendMessage = async (query: string) => {
    // 1. Optimistically append user message
    setMessages((prev) => [...prev, { role: 'user', text: query }]);
    setIsSending(true);

    // 2. Prepare an empty assistant message to stream tokens into
    setMessages((prev) => [...prev, { role: 'assistant', text: '' }]);

    try {
      await askChatQuestionStreamApi(
        {
          question: query,
          chatId: currentChatId || undefined,
          documentId: attachedDocuments[0]?.id,
          documentIds: attachedDocuments.map((d) => d.id),
        },
        {
          onMeta: (meta) => {
            if (!currentChatId && meta.chatId) {
              setCurrentChatId(meta.chatId);
              fetchChats();
            }
          },
          onSources: (sources) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx]?.role === 'assistant') {
                updated[lastIdx] = {
                  ...updated[lastIdx]!,
                  sources,
                };
              }
              return updated;
            });
          },
          onChunk: (chunkText) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx]?.role === 'assistant') {
                updated[lastIdx] = {
                  ...updated[lastIdx]!,
                  text: updated[lastIdx]!.text + chunkText,
                };
              }
              return updated;
            });
          },
          onDone: () => {
            setIsSending(false);
            fetchChats();
          },
          onError: (error) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx]?.role === 'assistant') {
                const existingText = updated[lastIdx]!.text;
                updated[lastIdx] = {
                  ...updated[lastIdx]!,
                  text: existingText || `Error: ${error}`,
                };
              }
              return updated;
            });
            setIsSending(false);
          },
        }
      );
    } catch (err: any) {
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx]?.role === 'assistant') {
          const existingText = updated[lastIdx]!.text;
          updated[lastIdx] = {
            ...updated[lastIdx]!,
            text: existingText || `Error: ${err?.message || 'Streaming failed.'}`,
          };
        }
        return updated;
      });
      setIsSending(false);
    }
  };

  return (
    <div className="dashboard-layout">
      {/* Top Navbar */}
      <ChatHeader
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
        onOpenUsage={() => {
          setIsSidebarOpen(false);
          setIsUsageOpen(true);
        }}
      />

      {/* Main Workspace */}
      <div className="workspace-container">
        {/* Knowledge / Sessions Sidebar */}
        <ChatSidebar
          chats={chats}
          currentChatId={currentChatId}
          onSelectChat={handleSelectChat}
          onNewChat={handleNewChat}
          onDeleteChat={handleDeleteChat}
          isLoading={isLoadingChats}
          documents={documents}
          isLoadingDocuments={isLoadingDocuments}
          onDeleteDocument={handleDeleteDocument}
          onAttachExistingDocument={handleAttachExistingDocument}
          attachedDocumentIds={attachedDocuments.map((d) => d.id)}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Main Chat Area */}
        <ChatMain
          messages={messages}
          attachedDocuments={attachedDocuments}
          onSendMessage={handleSendMessage}
          onAttachDocument={handleAttachDocument}
          onRemoveDocument={handleRemoveDocument}
          isLoading={isSending}
        />
      </div>

      {/* Right Slide-Over Usage Summary Drawer */}
      <UsageDrawer
        isOpen={isUsageOpen}
        onClose={() => setIsUsageOpen(false)}
      />
    </div>
  );
};

export default ChatDashboard;
