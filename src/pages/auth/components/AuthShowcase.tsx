import React from 'react';
import {
  BrainIcon,
  DatabaseIcon,
  ZapIcon,
  ShieldIcon,
} from '../../../components/Icons';


export const AuthShowcase: React.FC = () => {
  return (
    <aside className="auth-showcase">
      <div className="showcase-brand">
        <div className="brand-logo-glow">
          <BrainIcon size={28} className="text-accent" />
        </div>
        <div className="brand-text">
          <span className="brand-title">CogniRAG</span>
          <span className="brand-badge">AI Assistant</span>
        </div>
      </div>

      <div className="showcase-hero">
        <h1 className="showcase-heading">
          Talk to your documents with <span className="gradient-text">semantic precision.</span>
        </h1>
        <p className="showcase-subtext">
          Connect your vector stores, upload documents, and get real-time grounded answers with transparent citations.
        </p>
      </div>

      <div className="feature-cards">
        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <DatabaseIcon size={18} />
          </div>
          <div className="feature-info">
            <h4>Multi-Source Knowledge Ingestion</h4>
            <p>Chat seamlessly with PDFs, text corpora, and real-time knowledge bases.</p>
          </div>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <ZapIcon size={18} />
          </div>
          <div className="feature-info">
            <h4>High-Speed Vector Search</h4>
            <p>Millisecond latency vector retrieval powered by modern embeddings.</p>
          </div>
        </div>

        <div className="feature-card">
          <div className="feature-icon-wrapper">
            <ShieldIcon size={18} />
          </div>
          <div className="feature-info">
            <h4>Secure & Isolated Workspaces</h4>
            <p>Full enterprise token authentication with rate-limiting and session guard.</p>
          </div>
        </div>
      </div>
    </aside>
  );
};
