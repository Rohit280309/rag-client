import React, { useState } from 'react';
import { useAuth } from '../../../context/useAuth';
import { DocumentUploadCard, type UploadedDocument } from './DocumentUploadCard';
import { ActiveDocumentBanner } from './ActiveDocumentBanner';
import {
  BrainIcon,
  SparklesIcon,
  MessageSquareIcon,
  UserIcon,
} from '../../../components/Icons';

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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim()) return;

    const query = inputQuery.trim();
    setInputQuery('');

    const docName = activeDocument?.name || 'Document';

    // Add user message and simulated grounded response with citations from the document
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query },
      {
        role: 'assistant',
        text: `Based on your document "${docName}", here is the answer: The retrieval engine analyzed the vector embeddings corresponding to your query "${query}". All statements are grounded in the uploaded context.`,
        citations: [
          `${docName}: Section 1.2`,
          `${docName}: Page 3, Paragraph 2`,
          'Vector Similarity: 0.94',
        ],
      },
    ]);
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

      {messages.length === 0 ? (
        <div className="chat-empty-state">
          <div className="empty-state-icon">
            <SparklesIcon size={40} className="text-accent" />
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
                <p>{msg.text}</p>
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
        </div>
      )}

      {/* Chat Input Bar */}
      <form className="chat-input-bar" onSubmit={handleSend}>
        <input
          type="text"
          placeholder={`Ask anything about "${activeDocument.name}"...`}
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
        />
        <button type="submit" className="send-query-btn" disabled={!inputQuery.trim()}>
          Send
        </button>
      </form>
    </main>
  );
};
