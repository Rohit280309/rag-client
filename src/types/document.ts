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

export interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: Date;
}
