import React, { useState } from 'react';
import { DatabaseIcon, FileTextIcon, ChevronDownIcon } from '../../../components/Icons';
import type { ChatSource } from '../../../api/chat';
import type { UploadedDocument } from '../../../types/document';

interface ChatSourcesProps {
  sources: ChatSource[];
  activeDocument: UploadedDocument | null;
}

export const ChatSources: React.FC<ChatSourcesProps> = ({ sources, activeDocument }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="chat-sources-container">
      <button
        type="button"
        className="chat-sources-toggle"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
      >
        <div className="sources-toggle-left">
          <DatabaseIcon size={14} className="text-accent" />
          <span className="sources-title">
            Retrieved Sources
          </span>
          <span className="sources-count-badge">
            {sources.length} {sources.length === 1 ? 'chunk' : 'chunks'}
          </span>
        </div>
        <div className={`sources-toggle-icon ${isExpanded ? 'rotated' : ''}`}>
          <ChevronDownIcon size={14} />
        </div>
      </button>

      {isExpanded && (
        <div className="chat-sources-list">
          {sources.map((source, index) => {
            const isCurrentDoc = activeDocument?.id === source.documentId;
            const docLabel =
              source.fileName ||
              (isCurrentDoc
                ? activeDocument.name
                : `Doc ${source.documentId.slice(0, 8)}...`);
            const scorePercent = (source.similarity * 100).toFixed(1);

            return (
              <div
                key={`${source.documentId}-${source.chunkIndex}-${index}`}
                className="source-card"
                title={`File: ${source.fileName || source.documentId}\nChunk Index: ${source.chunkIndex + 1}\nSimilarity: ${(source.similarity * 100).toFixed(2)}%`}
              >
                <div className="source-card-main">
                  <div className="source-icon-wrap">
                    <FileTextIcon size={14} />
                  </div>
                  <div className="source-details">
                    <div className="source-doc-name">{docLabel}</div>
                    <div className="source-chunk-meta">
                      <span>Chunk {source.chunkIndex + 1}</span>
                      <span className="source-dot">•</span>
                      <span className="source-id-preview">
                        ID: {source.documentId.slice(0, 8)}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={`source-similarity-pill ${
                    source.similarity >= 0.7
                      ? 'high-match'
                      : source.similarity >= 0.5
                      ? 'medium-match'
                      : 'low-match'
                  }`}
                >
                  {scorePercent}% match
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
