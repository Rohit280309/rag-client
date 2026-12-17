import React, { useState } from 'react';
import {
  MessageSquareIcon,
  PlusIcon,
  FileTextIcon,
  CodeIcon,
  TrashIcon,
  DatabaseIcon,
  CheckCircleIcon,
  LoaderIcon,
  BrainIcon,
  XIcon,
} from '../../../components/Icons';
import type { ChatItem } from '../../../api/chat';
import type { DocumentItem } from '../../../types/document';
import { isCodeFile } from '../../../utils/fileTypes';

interface ChatSidebarProps {
  chats: ChatItem[];
  currentChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  isLoading?: boolean;
  documents?: DocumentItem[];
  isLoadingDocuments?: boolean;
  onDeleteDocument?: (docId: string) => Promise<void>;
  onAttachExistingDocument?: (doc: DocumentItem) => void;
  attachedDocumentIds?: string[];
  isOpen?: boolean;
  onClose?: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  chats,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  isLoading = false,
  documents = [],
  isLoadingDocuments = false,
  onDeleteDocument,
  onAttachExistingDocument,
  attachedDocumentIds = [],
  isOpen = false,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'chats' | 'documents'>('chats');
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDeleteDocClick = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDeleteDocument) return;
    if (window.confirm('Are you sure you want to delete this document from the knowledge base?')) {
      try {
        setDeletingDocId(docId);
        await onDeleteDocument(docId);
      } finally {
        setDeletingDocId(null);
      }
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`workspace-sidebar ${isOpen ? 'open' : ''}`}>
        {/* Mobile Drawer Header */}
        <div className="mobile-sidebar-header">
          <div className="mobile-sidebar-brand">
            <BrainIcon size={18} className="text-accent" />
            <span>Workspace</span>
          </div>
          {onClose && (
            <button
              type="button"
              className="mobile-sidebar-close-btn"
              onClick={onClose}
              aria-label="Close sidebar"
            >
              <XIcon size={18} />
            </button>
          )}
        </div>

        {/* Sidebar View Switcher Tabs */}
      <div className="sidebar-tabs-container">
        <button
          type="button"
          className={`sidebar-tab-btn ${activeTab === 'chats' ? 'active' : ''}`}
          onClick={() => setActiveTab('chats')}
        >
          <MessageSquareIcon size={14} />
          <span>Chats</span>
          <span className="sidebar-tab-count">{chats.length}</span>
        </button>
        <button
          type="button"
          className={`sidebar-tab-btn ${activeTab === 'documents' ? 'active' : ''}`}
          onClick={() => setActiveTab('documents')}
        >
          <DatabaseIcon size={14} />
          <span>Knowledge</span>
          <span className="sidebar-tab-count">{documents.length}</span>
        </button>
      </div>

      {activeTab === 'chats' ? (
        <>
          {/* New Chat Action Button */}
          <button
            type="button"
            className="new-chat-btn"
            onClick={onNewChat}
            id="new-chat-button"
            title="Start a new chat conversation"
          >
            <div className="new-chat-btn-content">
              <span className="new-chat-icon-wrapper">
                <PlusIcon size={18} />
              </span>
              <span>New Chat</span>
            </div>
          </button>

          {/* Recent Chats Section */}
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <MessageSquareIcon size={15} />
              <span>Recent Chats</span>
            </div>
            <ul className="sidebar-list">
              {/* Active unsaved new conversation pill if no chat is currently selected */}
              {!currentChatId && (
                <li className="sidebar-item active">
                  <div className="sidebar-item-content">
                    <div className="sidebar-item-main">
                      <PlusIcon size={14} className="text-accent" />
                      <span className="sidebar-item-title">New Conversation</span>
                    </div>
                  </div>
                </li>
              )}

              {chats.map((chat) => {
                const isActive = chat.id === currentChatId;
                const hasDocs = chat.documents && chat.documents.length > 0;
                const displayName =
                  chat.title ||
                  (hasDocs ? chat.documents[0]?.document?.fileName : null) ||
                  'Conversation';

                return (
                  <li
                    key={chat.id}
                    className={`sidebar-item ${isActive ? 'active' : ''}`}
                    onClick={() => onSelectChat(chat.id)}
                  >
                    <div className="sidebar-item-content">
                      <div className="sidebar-item-main">
                        {hasDocs ? (
                          <FileTextIcon
                            size={14}
                            className={isActive ? 'text-accent' : ''}
                          />
                        ) : (
                          <MessageSquareIcon
                            size={14}
                            className={isActive ? 'text-accent' : ''}
                          />
                        )}
                        <span className="sidebar-item-title" title={displayName}>
                          {displayName}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="sidebar-delete-btn"
                        title="Delete chat"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteChat(chat.id);
                        }}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  </li>
                );
              })}

              {!isLoading && chats.length === 0 && currentChatId && (
                <div className="sidebar-empty-hint">No past conversations</div>
              )}
            </ul>
          </div>
        </>
      ) : (
        /* Knowledge Base / Documents Tab */
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <DatabaseIcon size={15} />
            <span>Documents ({documents.length})</span>
          </div>

          <ul className="sidebar-list document-list">
            {isLoadingDocuments ? (
              <div className="sidebar-loading-box">
                <LoaderIcon size={18} className="animate-spin text-accent" />
                <span>Loading documents...</span>
              </div>
            ) : documents.length === 0 ? (
              <div className="sidebar-empty-hint">
                <p>No documents uploaded yet.</p>
                <p className="sidebar-empty-subhint">
                  Upload a PDF or code file in chat to build your knowledge base.
                </p>
              </div>
            ) : (
              documents.map((doc) => {
                const isAttached = attachedDocumentIds.includes(doc.id);
                const isDeleting = deletingDocId === doc.id;
                const isReady = doc.status === 'READY' || doc.embeddingStatus === 'COMPLETED';
                const isFailed = doc.status === 'FAILED' || doc.embeddingStatus === 'FAILED';
                const isProcessing = !isReady && !isFailed;

                return (
                  <li
                    key={doc.id}
                    className={`sidebar-doc-card ${isAttached ? 'attached' : ''}`}
                    onClick={() => onAttachExistingDocument?.(doc)}
                    title={
                      isAttached
                        ? 'Already active in current chat'
                        : 'Click to attach to active conversation'
                    }
                  >
                    <div className="sidebar-doc-top">
                      <div className="sidebar-doc-icon-wrapper">
                        {isCodeFile(doc.fileName) ? (
                          <CodeIcon size={16} />
                        ) : (
                          <FileTextIcon size={16} />
                        )}
                      </div>
                      <span className="sidebar-doc-name" title={doc.fileName}>
                        {doc.fileName}
                      </span>
                      <button
                        type="button"
                        className="sidebar-doc-delete-btn"
                        title="Delete document"
                        disabled={isDeleting}
                        onClick={(e) => handleDeleteDocClick(doc.id, e)}
                      >
                        {isDeleting ? (
                          <LoaderIcon size={13} className="animate-spin" />
                        ) : (
                          <TrashIcon size={13} />
                        )}
                      </button>
                    </div>

                    <div className="sidebar-doc-meta">
                      <span className="sidebar-doc-size">
                        {formatFileSize(doc.fileSize)}
                      </span>
                      {doc.chunkCount > 0 && (
                        <>
                          <span className="sidebar-meta-bullet">•</span>
                          <span className="sidebar-doc-chunks">
                            {doc.chunkCount} chunks
                          </span>
                        </>
                      )}
                      <div className="sidebar-doc-status-wrapper">
                        {isReady ? (
                          <span className="doc-status-pill ready">
                            <span className="status-dot green" />
                            <span>Ready</span>
                          </span>
                        ) : isProcessing ? (
                          <span className="doc-status-pill processing">
                            <LoaderIcon size={10} className="animate-spin text-warning" />
                            <span>Embedding</span>
                          </span>
                        ) : (
                          <span className="doc-status-pill failed">
                            <span className="status-dot red" />
                            <span>Failed</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {isAttached && (
                      <div className="sidebar-doc-active-pill">
                        <CheckCircleIcon size={12} />
                        <span>Active in context</span>
                      </div>
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </aside>
    </>
  );
};

export default ChatSidebar;
