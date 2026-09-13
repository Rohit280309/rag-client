import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';
import {
  BrainIcon,
  LogOutIcon,
  SparklesIcon,
  MessageSquareIcon,
  DatabaseIcon,
  UserIcon,
} from './Icons';

export const ChatDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string; citations?: string[] }>>([]);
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
    <div className="dashboard-layout">
      {/* Top Navbar */}
      <header className="dashboard-header">
        <div className="brand-group">
          <div className="brand-icon">
            <BrainIcon size={22} className="text-accent" />
          </div>
          <span className="brand-name">CogniRAG</span>
          <span className="version-tag">Chat Engine v1.0</span>
        </div>

        <div className="user-profile-bar">
          <div className="user-info-pill">
            <div className="avatar-circle">
              <UserIcon size={16} />
            </div>
            <div className="user-details">
              <span className="user-name">{user?.name || 'Explorer'}</span>
              <span className="user-email">{user?.email}</span>
            </div>
          </div>
          <button type="button" className="logout-button" onClick={logout} title="Sign Out">
            <LogOutIcon size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="workspace-container">
        {/* Knowledge Sidebar */}
        <aside className="workspace-sidebar">
          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <DatabaseIcon size={16} />
              <span>Knowledge Stores</span>
            </div>
            <ul className="sidebar-list">
              <li className="sidebar-item active">
                <span className="dot dot-green" />
                <span>Default Document Store</span>
              </li>
              <li className="sidebar-item">
                <span className="dot dot-blue" />
                <span>API & System Architecture</span>
              </li>
              <li className="sidebar-item">
                <span className="dot dot-purple" />
                <span>Codebase Embeddings</span>
              </li>
            </ul>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <MessageSquareIcon size={16} />
              <span>Recent Chats</span>
            </div>
            <ul className="sidebar-list">
              <li className="sidebar-item active">
                <span>Welcome Session</span>
              </li>
              <li className="sidebar-item">
                <span>Vector Index Pipeline</span>
              </li>
            </ul>
          </div>

          <div className="sidebar-footer">
            <div className="server-status">
              <span className="status-dot pulsating" />
              <span>Backend: Connected (Port 5000)</span>
            </div>
          </div>
        </aside>

        {/* Chat Area */}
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
      </div>
    </div>
  );
};
