import React from 'react';
import type { UploadedDocument } from '../../../types/document';
import { FileTextIcon, CodeIcon, XIcon, LoaderIcon } from '../../../components/Icons';
import { isCodeFile } from '../../../utils/fileTypes';

interface ActiveDocumentBannerProps {
  document: UploadedDocument;
  onRemoveDocument: () => void;
}

export const ActiveDocumentBanner: React.FC<ActiveDocumentBannerProps> = ({
  document,
  onRemoveDocument,
}) => {
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const isEmbedding =
    document.status === 'PROCESSING' ||
    document.status === 'EMBEDDING' ||
    document.status === 'PENDING';
  const isFailed = document.status === 'FAILED';

  return (
    <div className="active-doc-banner">
      <div className="active-doc-left">
        <div className="active-doc-icon">
          {isCodeFile(document.name) ? (
            <CodeIcon size={18} />
          ) : (
            <FileTextIcon size={18} />
          )}
        </div>
        <div className="active-doc-info">
          <span className="active-doc-title" title={document.name}>
            {document.name}
          </span>
          <span className="active-doc-size">
            ({formatFileSize(document.size)}
            {document.chunkCount ? ` • ${document.chunkCount} chunks` : ''})
          </span>
        </div>
      </div>

      <div className="active-doc-right">
        <div className={`active-doc-badge ${isEmbedding ? 'processing' : isFailed ? 'failed' : 'ready'}`}>
          {isEmbedding ? (
            <>
              <LoaderIcon size={13} className="text-warning animate-spin" />
              <span>Embedding Chunks...</span>
            </>
          ) : isFailed ? (
            <>
              <span className="status-dot red" />
              <span>Embedding Failed</span>
            </>
          ) : (
            <>
              <span className="status-dot pulsating" />
              <span>{document.chunkCount ? `Ready (${document.chunkCount} chunks)` : 'Active Context'}</span>
            </>
          )}
        </div>
        <button
          type="button"
          className="active-doc-change-btn"
          onClick={onRemoveDocument}
          title="Change document"
        >
          <XIcon size={14} />
          <span>Change</span>
        </button>
      </div>
    </div>
  );
};
