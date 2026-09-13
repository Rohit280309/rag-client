import React, { useState, useRef } from 'react';
import {
  UploadCloudIcon,
  FileTextIcon,
  CheckCircleIcon,
  LoaderIcon,
  XIcon,
} from '../../../components/Icons';

export interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: Date;
}

interface DocumentUploadCardProps {
  onDocumentReady: (doc: UploadedDocument) => void;
}

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({ onDocumentReady }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const processFile = (file: File) => {
    setError(null);
    // Allowed extensions: pdf, txt, docx, md, csv, json
    const allowed = /\.(pdf|txt|docx|md|csv|json)$/i;
    if (!allowed.test(file.name)) {
      setError('Please upload a supported format: PDF, TXT, DOCX, MD, or CSV.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setError('File size exceeds the 25MB limit.');
      return;
    }

    setSelectedFile(file);
    startUploadSimulation(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const startUploadSimulation = (file: File) => {
    setIsProcessing(true);
    setUploadProgress(15);

    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev === null) return 15;
        if (prev >= 90) {
          clearInterval(interval);
          setTimeout(() => {
            setUploadProgress(100);
            setIsProcessing(false);
            onDocumentReady({
              id: `doc_${Date.now()}`,
              name: file.name,
              size: file.size,
              type: file.type || 'document',
              uploadedAt: new Date(),
            });
          }, 400);
          return 90;
        }
        return prev + 25;
      });
    }, 150);
  };

  const handleClear = () => {
    setSelectedFile(null);
    setUploadProgress(null);
    setIsProcessing(false);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="upload-container">
      <div className="upload-header">
        <div className="upload-badge-icon">
          <UploadCloudIcon size={32} />
        </div>
        <h2>Attach a Document to Begin</h2>
        <p>
          Every new chat is grounded in your uploaded document. Upload a file to index its semantic embeddings and chat interactively.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ maxWidth: 500, margin: '0 auto 1.25rem' }}>
          <span>{error}</span>
        </div>
      )}

      {!selectedFile ? (
        <div
          className={`dropzone-card ${dragActive ? 'drag-active' : ''}`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.docx,.md,.csv,.json"
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />
          <div className="dropzone-icon-circle">
            <UploadCloudIcon size={32} />
          </div>
          <div className="dropzone-text">
            <h3>Click to upload or drag and drop</h3>
            <p>PDF, TXT, DOCX, MD, or CSV (up to 25MB)</p>
          </div>
          <div className="supported-badges">
            <span className="file-pill">PDF</span>
            <span className="file-pill">DOCX</span>
            <span className="file-pill">TXT</span>
            <span className="file-pill">MARKDOWN</span>
            <span className="file-pill">CSV</span>
          </div>
        </div>
      ) : (
        <div className="file-status-card">
          <div className="file-info-header">
            <div className="file-type-icon">
              <FileTextIcon size={24} />
            </div>
            <div className="file-meta">
              <h4>{selectedFile.name}</h4>
              <span>{formatFileSize(selectedFile.size)}</span>
            </div>
            {!isProcessing && uploadProgress === 100 ? (
              <div className="file-ready-tag">
                <CheckCircleIcon size={16} />
                <span>Indexed</span>
              </div>
            ) : (
              <button
                type="button"
                className="clear-file-btn"
                onClick={handleClear}
                title="Cancel"
              >
                <XIcon size={16} />
              </button>
            )}
          </div>

          <div className="progress-container">
            <div className="progress-label">
              <span>
                {isProcessing
                  ? 'Generating semantic vector embeddings...'
                  : 'Document ready for Q&A'}
              </span>
              <span>{uploadProgress || 0}%</span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${uploadProgress || 0}%` }}
              />
            </div>
          </div>

          {isProcessing && (
            <div className="indexing-note">
              <LoaderIcon size={16} />
              <span>Splitting into semantic chunks and indexing...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
