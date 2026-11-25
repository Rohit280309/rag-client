export interface DocumentUploadUrlPayload {
  fileName: string;
  mimeType: string;
  fileSize: number;
}

export interface DocumentUploadUrlResponse {
  documentId: string;
  uploadUrl: string;
  expiresIn: number;
}

export interface DocumentItem {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: 'PENDING' | 'PROCESSING' | 'EMBEDDING' | 'READY' | 'FAILED';
  embeddingStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentStatusResponse {
  id: string;
  fileName: string;
  status: 'PENDING' | 'PROCESSING' | 'EMBEDDING' | 'READY' | 'FAILED';
  embeddingStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  chunkCount: number;
}

export interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: Date;
  status?: 'PENDING' | 'PROCESSING' | 'EMBEDDING' | 'READY' | 'FAILED';
  chunkCount?: number;
}
