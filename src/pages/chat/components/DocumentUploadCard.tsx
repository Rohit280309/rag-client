import React, { useState, useRef } from 'react';
import {
  UploadCloudIcon,
  FileTextIcon,
  CodeIcon,
  CheckCircleIcon,
  LoaderIcon,
  XIcon,
} from '../../../components/Icons';
import {
  getDocumentUploadUrlApi,
  uploadFileToPresignedUrl,
  pollDocumentUntilReady,
} from '../../../api/document';
import { isSupportedFile, isCodeFile, ACCEPTED_FILE_TYPES } from '../../../utils/fileTypes';
import type { UploadedDocument, DocumentStatusResponse } from '../../../types/document';

export type { UploadedDocument };

interface DocumentUploadCardProps {
  onDocumentReady: (doc: UploadedDocument) => void;
}

export const DocumentUploadCard: React.FC<DocumentUploadCardProps> = ({ onDocumentReady }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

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

  const processFile = async (file: File) => {
    setError(null);
    if (!isSupportedFile(file.name)) {
      setError(
        'Please upload a supported format: PDF, TXT, DOCX, MD, CSV, or code files (.ts, .py, .js, .go, .java, .rs, etc.).'
      );
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setError('File size exceeds the 50MB limit.');
      return;
    }

    setSelectedFile(file);
    setIsProcessing(true);
    setUploadProgress(5);
    setStatusMessage('Generating secure upload authorization...');

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // 1. Get presigned upload URL from backend
      const mimeType = file.type || 'application/octet-stream';
      const response = await getDocumentUploadUrlApi({
        fileName: file.name,
        mimeType,
        fileSize: file.size,
      });

      if (!response.success || !response.data?.uploadUrl) {
        throw new Error(response.message || 'Failed to obtain upload authorization URL.');
      }

      const { uploadUrl, documentId } = response.data;

      // 2. Upload file directly to S3 via presigned PUT URL
      setStatusMessage('Uploading document to storage...');
      await uploadFileToPresignedUrl(uploadUrl, file, {
        signal: abortController.signal,
        onProgress: (percent) => {
          const mappedPercent = Math.min(85, Math.max(10, Math.round(percent * 0.85)));
          setUploadProgress(mappedPercent);
          setStatusMessage(`Uploading document (${percent}%)...`);
        },
      });

      // 3. Poll document until worker finishes chunking and embedding
      setUploadProgress(90);
      setStatusMessage('Parsing semantic chunks & generating pgvector embeddings...');

      let finalStatus: DocumentStatusResponse | null = null;
      try {
        finalStatus = await pollDocumentUntilReady(documentId, {
          signal: abortController.signal,
          onStatusUpdate: (st) => {
            if (st.status === 'PROCESSING' || st.status === 'EMBEDDING') {
              setStatusMessage(`Generating vector embeddings (${st.chunkCount} chunks created)...`);
            } else if (st.status === 'READY') {
              setStatusMessage(`Embeddings ready! (${st.chunkCount} chunks indexed).`);
            }
          },
        });
      } catch (pollErr: any) {
        console.warn('Document readiness notice:', pollErr?.message);
      }

      // 4. Complete
      setUploadProgress(100);
      setStatusMessage('Document uploaded and ready for questions!');
      setIsProcessing(false);

      onDocumentReady({
        id: documentId,
        name: file.name,
        size: file.size,
        type: file.type || 'document',
        uploadedAt: new Date(),
        status: finalStatus?.status || 'READY',
        chunkCount: finalStatus?.chunkCount,
      });
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return;
      }
      setIsProcessing(false);
      setUploadProgress(null);
      setError(err?.message || 'Failed to upload document. Please try again.');
    } finally {
      abortControllerRef.current = null;
    }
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

  const handleClear = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setSelectedFile(null);
    setUploadProgress(null);
    setIsProcessing(false);
    setStatusMessage('');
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
            accept={ACCEPTED_FILE_TYPES}
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />
          <div className="dropzone-icon-circle">
            <UploadCloudIcon size={32} />
          </div>
          <div className="dropzone-text">
            <h3>Click to upload or drag and drop</h3>
            <p>Documents (PDF, TXT, DOCX, MD, CSV) or Code (.ts, .py, .prisma, .go, .rs, etc.) up to 50MB</p>
          </div>
          <div className="supported-badges">
            <span className="file-pill">PDF</span>
            <span className="file-pill">DOCX</span>
            <span className="file-pill">TXT</span>
            <span className="file-pill">MARKDOWN</span>
            <span className="file-pill">CSV / JSON</span>
            <span className="file-pill code-pill">CODE & PRISMA</span>
          </div>
        </div>
      ) : (
        <div className="file-status-card">
          <div className="file-info-header">
            <div className="file-type-icon">
              {isCodeFile(selectedFile.name) ? (
                <CodeIcon size={24} />
              ) : (
                <FileTextIcon size={24} />
              )}
            </div>
            <div className="file-meta">
              <h4>{selectedFile.name}</h4>
              <span>{formatFileSize(selectedFile.size)}</span>
            </div>
            {!isProcessing && uploadProgress === 100 ? (
              <div className="file-ready-tag">
                <CheckCircleIcon size={16} />
                <span>Uploaded</span>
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
              <span>{statusMessage || (isProcessing ? 'Processing document...' : 'Document ready')}</span>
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
              <span>Direct streaming to S3 bucket...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
