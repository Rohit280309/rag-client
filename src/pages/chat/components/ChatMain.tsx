import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../../context/useAuth';
import {
  BrainIcon,
  SparklesIcon,
  MessageSquareIcon,
  UserIcon,
  LoaderIcon,
  PaperclipIcon,
  FileTextIcon,
  CodeIcon,
  XIcon,
} from '../../../components/Icons';
import { MarkdownView } from '../../../components/MarkdownView';
import { getDocumentUploadUrlApi, uploadFileToPresignedUrl } from '../../../api/document';
import { isSupportedFile, isCodeFile, ACCEPTED_FILE_TYPES } from '../../../utils/fileTypes';
import type { UploadedDocument } from '../../../types/document';
import type { ChatSource } from '../../../api/chat';

export interface ChatMessage {
  id?: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: ChatSource[];
}

interface ChatMainProps {
  messages: ChatMessage[];
  attachedDocuments: UploadedDocument[];
  onSendMessage: (query: string) => Promise<void>;
  onAttachDocument: (doc: UploadedDocument) => Promise<void>;
  onRemoveDocument: (docId: string) => Promise<void>;
  isLoading: boolean;
}

export const ChatMain: React.FC<ChatMainProps> = ({
  messages,
  attachedDocuments,
  onSendMessage,
  onAttachDocument,
  onRemoveDocument,
  isLoading,
}) => {
  const { user } = useAuth();
  const [inputQuery, setInputQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadFileName, setUploadFileName] = useState<string>('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const chatScrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = (smooth = false) => {
    if (chatScrollAreaRef.current) {
      chatScrollAreaRef.current.scrollTo({
        top: chatScrollAreaRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
    }
  };

  useEffect(() => {
    // While streaming tokens, scroll instantly to avoid browser smooth-scroll cancellation
    scrollToBottom(false);

    // After a short delay (for code blocks and layout to settle), ensure we are pinned to bottom
    const timer = setTimeout(() => {
      scrollToBottom(!isLoading);
    }, 60);

    return () => clearTimeout(timer);
  }, [messages, isLoading, isUploading]);

  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    if (!isSupportedFile(file.name)) {
      setUploadError(
        'Supported formats: PDF, TXT, DOCX, MD, CSV, or Code files (.ts, .py, .go, .rs, .js, etc.).'
      );
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setUploadError('File size exceeds the 50MB limit.');
      return;
    }

    setIsUploading(true);
    setUploadFileName(file.name);
    setUploadProgress(10);

    try {
      const mimeType = file.type || 'application/octet-stream';
      const response = await getDocumentUploadUrlApi({
        fileName: file.name,
        mimeType,
        fileSize: file.size,
      });

      if (!response.success || !response.data?.uploadUrl) {
        throw new Error(response.message || 'Failed to authorize document upload.');
      }

      const { uploadUrl, documentId } = response.data;

      await uploadFileToPresignedUrl(uploadUrl, file, {
        onProgress: (percent) => {
          setUploadProgress(percent);
        },
      });

      setUploadProgress(100);

      const newDoc: UploadedDocument = {
        id: documentId,
        name: file.name,
        size: file.size,
        type: file.type || 'document',
        uploadedAt: new Date(),
      };

      await onAttachDocument(newDoc);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload document.');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      setUploadFileName('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isLoading) return;

    const query = inputQuery.trim();
    setInputQuery('');
    await onSendMessage(query);
  };

  const handleSuggestionClick = (prompt: string) => {
    setInputQuery(prompt);
  };

  const activeDocPlaceholder =
    attachedDocuments.length === 1
      ? `Ask anything about "${attachedDocuments[0]?.name}"...`
      : attachedDocuments.length > 1
        ? `Ask questions across ${attachedDocuments.length} attached documents...`
        : 'Ask a question, or attach a document...';

  return (
    <main className="chat-main chat-active-state">
      {/* Hidden File Input for Paperclip / Attach Document Button */}
      <input
        type="file"
        ref={fileInputRef}
        accept={ACCEPTED_FILE_TYPES}
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />

      {/* Scrollable middle container */}
      <div className="chat-scroll-area" ref={chatScrollAreaRef}>
        {uploadError && (
          <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
            <span>{uploadError}</span>
          </div>
        )}

        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="empty-state-icon">
              <SparklesIcon size={36} className="text-accent" />
            </div>

            {attachedDocuments.length > 0 ? (
              <>
                <h2>
                  Ready to chat with{' '}
                  <span className="gradient-text">
                    {attachedDocuments.map((d) => d.name).join(', ')}
                  </span>
                </h2>
                <p>
                  Hello {user?.name || user?.email?.split('@')[0]}! Your document(s) are attached and ready for question answering. Ask anything or pick a suggestion below.
                </p>

                <div className="suggestion-grid">
                  <button
                    type="button"
                    className="suggestion-card"
                    onClick={() =>
                      handleSuggestionClick(
                        `Provide a comprehensive summary of ${attachedDocuments[0]?.name}`
                      )
                    }
                  >
                    <SparklesIcon size={16} className="text-accent" />
                    <span>Provide a comprehensive summary of {attachedDocuments[0]?.name}</span>
                  </button>
                  <button
                    type="button"
                    className="suggestion-card"
                    onClick={() =>
                      handleSuggestionClick('What are the key findings, conclusions, and data points?')
                    }
                  >
                    <MessageSquareIcon size={16} className="text-accent" />
                    <span>What are the key findings, conclusions, and data points?</span>
                  </button>
                  <button
                    type="button"
                    className="suggestion-card"
                    onClick={() =>
                      handleSuggestionClick('Extract all action items, dates, and stakeholders mentioned')
                    }
                  >
                    <BrainIcon size={16} className="text-accent" />
                    <span>Extract all action items, dates, and stakeholders mentioned</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2>
                  How can I help you <span className="gradient-text">today?</span>
                </h2>
                <p>
                  Upload and attach documents to ground your answers in specific knowledge, or ask a question directly.
                </p>

                <div className="suggestion-grid">
                  <button
                    type="button"
                    className="suggestion-card"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <PaperclipIcon size={16} className="text-accent" />
                    <span>Attach a document (PDF, TXT, DOCX, CSV) to this conversation</span>
                  </button>
                  <button
                    type="button"
                    className="suggestion-card"
                    onClick={() =>
                      handleSuggestionClick('Explain what documents are currently indexed in the system')
                    }
                  >
                    <MessageSquareIcon size={16} className="text-accent" />
                    <span>Explain what documents are currently indexed in the system</span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="chat-thread">
            {messages.map((msg, i) => (
              <div key={msg.id || i} className={`chat-message ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'assistant' ? <BrainIcon size={18} /> : <UserIcon size={15} />}
                </div>
                <div className="message-body">
                  {msg.role === 'assistant' ? (
                    msg.text ? (
                      <MarkdownView content={msg.text} />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', opacity: 0.75, padding: '0.25rem 0' }}>
                        <LoaderIcon size={16} />
                        <span style={{ fontSize: '0.88rem' }}>Thinking & retrieving knowledge...</span>
                      </div>
                    )
                  ) : (
                    <p className="user-message-text">{msg.text}</p>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Sticky Bottom Message Box with Attached Document Pills */}
      <div className="chat-input-sticky-wrapper">
        {/* Attached Document Badges displayed right inside/above the input box */}
        {(attachedDocuments.length > 0 || isUploading) && (
          <div className="input-attached-docs">
            {attachedDocuments.map((doc) => (
              <div key={doc.id} className="input-doc-pill">
                <div className="input-doc-icon">
                  {isCodeFile(doc.name) ? (
                    <CodeIcon size={14} />
                  ) : (
                    <FileTextIcon size={14} />
                  )}
                </div>
                <span className="input-doc-name" title={doc.name}>
                  {doc.name}
                </span>
                {doc.size ? (
                  <span className="input-doc-size">({formatFileSize(doc.size)})</span>
                ) : null}
                <button
                  type="button"
                  className="input-doc-remove-btn"
                  onClick={() => onRemoveDocument(doc.id)}
                  title="Detach document from this chat"
                >
                  <XIcon size={12} />
                </button>
              </div>
            ))}

            {isUploading && (
              <div className="input-doc-pill uploading">
                <div className="input-doc-icon">
                  <LoaderIcon size={13} />
                </div>
                <span className="input-doc-name" title={uploadFileName}>
                  Uploading {uploadFileName}
                </span>
                <span className="input-doc-size">({uploadProgress || 0}%)</span>
              </div>
            )}
          </div>
        )}

        <form className="chat-input-bar" onSubmit={handleSubmit}>
          {/* Attach Document Button */}
          <button
            type="button"
            className="attach-doc-btn"
            onClick={() => fileInputRef.current?.click()}
            title="Attach a document to this chat"
            disabled={isUploading}
          >
            <PaperclipIcon size={18} />
          </button>

          <input
            type="text"
            placeholder={activeDocPlaceholder}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            disabled={isLoading}
          />

          <button
            type="submit"
            className="send-query-btn"
            disabled={!inputQuery.trim() || isLoading}
          >
            {isLoading ? <LoaderIcon size={16} /> : 'Send'}
          </button>
        </form>
      </div>
    </main>
  );
};

export default ChatMain;
