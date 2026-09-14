import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../../context/useAuth';
import { DocumentUploadCard, type UploadedDocument } from './DocumentUploadCard';
import { ActiveDocumentBanner } from './ActiveDocumentBanner';
import {
  BrainIcon,
  SparklesIcon,
  MessageSquareIcon,
  UserIcon,
  LoaderIcon,
} from '../../../components/Icons';
import { askChatQuestionApi } from '../../../api/chat';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  citations?: string[];
}

interface ChatMainProps {
  activeDocument: UploadedDocument | null;
  setActiveDocument: (doc: UploadedDocument | null) => void;
}

export const ChatMain: React.FC<ChatMainProps> = ({ activeDocument, setActiveDocument }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isLoading) return;

    const query = inputQuery.trim();
    setInputQuery('');

    // Add user message to thread
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query },
    ]);

    setIsLoading(true);

    try {
      const response = await askChatQuestionApi({ question: query });
      const data = response.data;

      let displayText = '';
      if (Array.isArray(data)) {
        displayText = `Answer generated`;
      } else if (typeof data === 'string') {
        displayText = data;
      } else {
        displayText = JSON.stringify(data, null, 2);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: displayText,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Error: ${err?.message || 'Failed to get answer from server.'}`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestionClick = (prompt: string) => {
    setInputQuery(prompt);
  };

  // 1. If no document is attached to this chat, enforce document upload first
  if (!activeDocument) {
    return (
      <main className="chat-main upload-state">
        <DocumentUploadCard onDocumentReady={setActiveDocument} />
      </main>
    );
  }

  // 2. Once a document is attached, show active document banner and chat interface
  return (
    <main className="chat-main chat-active-state">
      {/* Active Document Top Banner */}
      <ActiveDocumentBanner
        document={activeDocument}
        onRemoveDocument={() => {
          setActiveDocument(null);
          setMessages([]);
        }}
      />

      {/* Scrollable Middle Container */}
      <div className="chat-scroll-area">
        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="empty-state-icon">
              <SparklesIcon size={36} className="text-accent" />
            </div>
            <h2>
              Ready to chat with <span className="gradient-text">{activeDocument.name}</span>
            </h2>
            <p>
              Hello {user?.name || user?.email?.split('@')[0]}! Your document has been indexed into semantic chunks. Ask any specific question or choose a prompt below.
            </p>

            <div className="suggestion-grid">
              <button
                type="button"
                className="suggestion-card"
                onClick={() => handleSuggestionClick(`Provide a comprehensive executive summary of ${activeDocument.name}`)}
              >
                <SparklesIcon size={16} className="text-accent" />
                <span>Provide a comprehensive executive summary of {activeDocument.name}</span>
              </button>
              <button
                type="button"
                className="suggestion-card"
                onClick={() => handleSuggestionClick(`What are the key findings, conclusions, and data points?`)}
              >
                <MessageSquareIcon size={16} className="text-accent" />
                <span>What are the key findings, conclusions, and data points?</span>
              </button>
              <button
                type="button"
                className="suggestion-card"
                onClick={() => handleSuggestionClick(`Extract all action items, dates, and stakeholders mentioned`)}
              >
                <BrainIcon size={16} className="text-accent" />
                <span>Extract all action items, dates, and stakeholders mentioned</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="chat-thread">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-message ${msg.role}`}>
                <div className="message-avatar">
                  {msg.role === 'assistant' ? <BrainIcon size={18} /> : <UserIcon size={18} />}
                </div>
                <div className="message-body">
                  <p style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{msg.text}</p>
                  {msg.citations && (
                    <div className="citations-list">
                      <span className="citation-label">Citations:</span>
                      {msg.citations.map((c, idx) => (
                        <span key={idx} className="citation-pill">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="chat-message assistant">
                <div className="message-avatar">
                  <LoaderIcon size={18} />
                </div>
                <div className="message-body">
                  <p style={{ opacity: 0.7 }}>Thinking & generating response...</p>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Sticky Bottom Message Box */}
      <div className="chat-input-sticky-wrapper">
        <form className="chat-input-bar" onSubmit={handleSend}>
          <input
            type="text"
            placeholder={`Ask anything about "${activeDocument.name}"...`}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            disabled={isLoading}
          />
          <button type="submit" className="send-query-btn" disabled={!inputQuery.trim() || isLoading}>
            {isLoading ? <LoaderIcon size={16} /> : 'Send'}
          </button>
        </form>
      </div>
    </main>
  );
};
