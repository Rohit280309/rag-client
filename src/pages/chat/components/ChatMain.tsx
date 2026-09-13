import React, { useState } from 'react';
import { useAuth } from '../../../context/useAuth';
import {
  BrainIcon,
  SparklesIcon,
  MessageSquareIcon,
  DatabaseIcon,
  UserIcon,
} from '../../../components/Icons';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  citations?: string[];
}

export const ChatMain: React.FC = () => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState('');

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim()) return;

    const query = inputQuery.trim();
    setInputQuery('');

    // Add user message
    setMessages((prev) => [
      ...prev,
      { role: 'user', text: query },
      {
        role: 'assistant',
        text: `I received your query: "${query}". Your RAG knowledge retrieval engine is ready to index documents and provide answers with semantic context.`,
        citations: ['Auth module', 'Vector DB', 'rag-server:5000'],
      },
    ]);
  };

  const handleSuggestionClick = (prompt: string) => {
    setInputQuery(prompt);
  };

  return (
    <main className="chat-main">
      {messages.length === 0 ? (
        <div className="chat-empty-state">
          <div className="empty-state-icon">
            <SparklesIcon size={40} className="text-accent" />
          </div>
          <h2>
            Welcome, <span className="gradient-text">{user?.name || user?.email?.split('@')[0]}</span>
          </h2>
          <p>
            Your RAG session is authenticated and ready. Ask questions about your indexed documents or test semantic search.
          </p>

          <div className="suggestion-grid">
            <button
              type="button"
              className="suggestion-card"
              onClick={() => handleSuggestionClick('Explain the RAG indexing and embedding flow')}
            >
              <SparklesIcon size={16} className="text-accent" />
              <span>Explain the RAG indexing and embedding flow</span>
            </button>
            <button
              type="button"
              className="suggestion-card"
              onClick={() => handleSuggestionClick('What vector database is configured for document retrieval?')}
            >
              <DatabaseIcon size={16} className="text-accent" />
              <span>What vector database is configured for document retrieval?</span>
            </button>
            <button
              type="button"
              className="suggestion-card"
              onClick={() => handleSuggestionClick('Search recent document uploads for API keys and endpoints')}
            >
              <MessageSquareIcon size={16} className="text-accent" />
              <span>Search recent document uploads for API keys and endpoints</span>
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
                    <span className="citation-label">Sources:</span>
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
          placeholder="Ask anything about your documents or knowledge base..."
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
