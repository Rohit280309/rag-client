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
  EyeIcon,
  EyeOffIcon,
} from '../../../components/Icons';
import { MarkdownView } from '../../../components/MarkdownView';
import { ChatSources } from './ChatSources';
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
  const [pastedFileNotice, setPastedFileNotice] = useState<string | null>(null);
  const [isContextHidden, setIsContextHidden] = useState(false);

  const detectSnippetLanguage = (content: string): { ext: string; label: string } => {
    const trimmed = content.trim();

    // Prisma Schema
    if (
      trimmed.includes('datasource ') ||
      trimmed.includes('generator ') ||
      /model\s+\w+\s*\{/.test(trimmed) ||
      /enum\s+\w+\s*\{/.test(trimmed)
    ) {
      return { ext: '.prisma', label: 'prisma' };
    }

    // SQL
    if (/\bSELECT\b/i.test(trimmed) && /\bFROM\b/i.test(trimmed)) {
      return { ext: '.sql', label: 'sql' };
    }

    // TypeScript / TSX
    if (
      trimmed.includes('React.FC') ||
      trimmed.includes('import React') ||
      /<\w+[\s\S]*>[\s\S]*<\/\w+>/.test(trimmed) ||
      /return\s*\(\s*<\w+/.test(trimmed)
    ) {
      return { ext: '.tsx', label: 'tsx' };
    }

    if (
      trimmed.includes('interface ') ||
      trimmed.includes('type ') ||
      trimmed.includes(': string') ||
      trimmed.includes(': number') ||
      trimmed.includes(': boolean') ||
      (trimmed.includes('import ') && trimmed.includes(' from '))
    ) {
      return { ext: '.ts', label: 'ts' };
    }

    // Python
    if (
      trimmed.includes('def ') ||
      (trimmed.includes('class ') && trimmed.includes(':')) ||
      (trimmed.includes('import ') &&
        (trimmed.includes('numpy') || trimmed.includes('pandas') || trimmed.includes('torch'))) ||
      /if\s+__name__\s*==\s*['"]__main__['"]/.test(trimmed)
    ) {
      return { ext: '.py', label: 'py' };
    }

    // Go
    if (trimmed.includes('package main') || /func\s+\w+\(/.test(trimmed)) {
      return { ext: '.go', label: 'go' };
    }

    // Rust
    if (trimmed.includes('fn main()') || trimmed.includes('pub struct') || trimmed.includes('impl ')) {
      return { ext: '.rs', label: 'rust' };
    }

    // Java / C#
    if (trimmed.includes('public class ') || trimmed.includes('public static void main')) {
      return { ext: '.java', label: 'java' };
    }

    // HTML
    if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
      return { ext: '.html', label: 'html' };
    }

    // CSS
    if (
      /^[.#\w-]+\s*\{[\s\S]*\}/.test(trimmed) &&
      (trimmed.includes('margin:') || trimmed.includes('color:') || trimmed.includes('display:'))
    ) {
      return { ext: '.css', label: 'css' };
    }

    // JSON
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        JSON.parse(trimmed);
        return { ext: '.json', label: 'json' };
      } catch {
        // not json
      }
    }

    // JavaScript
    if (
      trimmed.includes('const ') ||
      trimmed.includes('let ') ||
      trimmed.includes('function ') ||
      trimmed.includes('console.log')
    ) {
      return { ext: '.js', label: 'js' };
    }

    return { ext: '.txt', label: 'snippet' };
  };

  const chatScrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 24), 180)}px`;
    }
  }, [inputQuery]);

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
    setIsContextHidden(false);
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

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputQuery.trim() || isLoading) return;

    const query = inputQuery.trim();
    setInputQuery('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSendMessage(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Send message on Enter (without Shift)
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (inputQuery.trim() && !isLoading) {
        handleSubmit();
      }
      return;
    }

    // Support Tab key for code / query indentation
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = target.value;
      const updated = val.substring(0, start) + '  ' + val.substring(end);
      setInputQuery(updated);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      }, 0);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (!pastedText) return;

    const lineCount = pastedText.split('\n').length;
    const charCount = pastedText.length;

    // Claude-style auto-conversion: threshold >= 80 lines OR >= 2500 characters
    if (lineCount >= 80 || charCount >= 2500) {
      e.preventDefault();

      if (isUploading) {
        setUploadError('Please wait for the current document upload to finish.');
        return;
      }

      const { ext, label } = detectSnippetLanguage(pastedText);
      const fileName = `pasted_${label}_${Date.now().toString().slice(-4)}${ext}`;

      const blob = new Blob([pastedText], { type: 'text/plain;charset=utf-8' });
      const file = new File([blob], fileName, {
        type: 'text/plain',
        lastModified: Date.now(),
      });

      setPastedFileNotice(
        `Large snippet (${lineCount.toLocaleString()} lines) converted to attached file "${fileName}".`
      );

      setTimeout(() => {
        setPastedFileNotice(null);
      }, 7000);

      await handleFileUpload(file);
    }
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
                      <>
                        <MarkdownView content={msg.text} />
                        {msg.sources && msg.sources.length > 0 && (
                          <ChatSources
                            sources={msg.sources}
                            activeDocument={attachedDocuments[0] || null}
                          />
                        )}
                      </>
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
          <div className="attached-docs-wrapper">
            {isContextHidden ? (
              <div className="attached-docs-collapsed">
                <div className="attached-docs-summary">
                  <PaperclipIcon size={12} />
                  <span>
                    {attachedDocuments.length + (isUploading ? 1 : 0)}{' '}
                    {attachedDocuments.length + (isUploading ? 1 : 0) === 1
                      ? 'file'
                      : 'files'}{' '}
                    attached
                  </span>
                </div>
                <button
                  type="button"
                  className="toggle-attached-docs-btn"
                  onClick={() => setIsContextHidden(false)}
                  title="Show attached files"
                >
                  <EyeIcon size={12} />
                  <span>Show</span>
                </button>
              </div>
            ) : (
              <div className="attached-docs-expanded">
                <div className="input-attached-docs">
                  {attachedDocuments.map((doc) => (
                    <div key={doc.id} className="input-doc-pill">
                      <div className="input-doc-icon">
                        {isCodeFile(doc.name) ? (
                          <CodeIcon size={13} />
                        ) : (
                          <FileTextIcon size={13} />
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
                        <XIcon size={11} />
                      </button>
                    </div>
                  ))}

                  {isUploading && (
                    <div className="input-doc-pill uploading">
                      <div className="input-doc-icon">
                        <LoaderIcon size={12} />
                      </div>
                      <span className="input-doc-name" title={uploadFileName}>
                        Uploading {uploadFileName}
                      </span>
                      <span className="input-doc-size">({uploadProgress || 0}%)</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="toggle-attached-docs-btn"
                  onClick={() => setIsContextHidden(true)}
                  title="Hide attached files"
                >
                  <EyeOffIcon size={12} />
                  <span>Hide</span>
                </button>
              </div>
            )}
          </div>
        )}

        {pastedFileNotice && (
          <div className="pasted-file-banner">
            <div className="pasted-file-banner-icon">
              <FileTextIcon size={14} />
            </div>
            <span className="pasted-file-banner-text">{pastedFileNotice}</span>
            <button
              type="button"
              onClick={() => setPastedFileNotice(null)}
              className="pasted-banner-close"
              title="Dismiss"
            >
              <XIcon size={12} />
            </button>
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

          <textarea
            ref={textareaRef}
            rows={1}
            placeholder={activeDocPlaceholder}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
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
