import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type {
  DocumentUploadUrlPayload,
  DocumentUploadUrlResponse,
  DocumentItem,
  DocumentStatusResponse,
} from '../types/document';

/**
 * Request a presigned S3 upload URL and record the document in database
 */
export async function getDocumentUploadUrlApi(
  payload: DocumentUploadUrlPayload
): Promise<ApiResponse<DocumentUploadUrlResponse>> {
  return api.post<ApiResponse<DocumentUploadUrlResponse>>('/document/upload-documents', payload);
}

/**
 * List all uploaded documents for current tenant
 */
export async function getDocumentsApi(): Promise<ApiResponse<DocumentItem[]>> {
  return api.get<ApiResponse<DocumentItem[]>>('/document');
}

/**
 * Get current processing and embedding status for a single document
 */
export async function getDocumentStatusApi(
  documentId: string
): Promise<ApiResponse<DocumentStatusResponse>> {
  return api.get<ApiResponse<DocumentStatusResponse>>(`/document/${documentId}/status`);
}

/**
 * Delete / soft-delete document, vectors, and S3 object
 */
export async function deleteDocumentApi(
  documentId: string
): Promise<ApiResponse<{ success: boolean; message: string }>> {
  return api.delete<ApiResponse<{ success: boolean; message: string }>>(`/document/${documentId}`);
}

/**
 * Poll document status until it transitions to READY or FAILED
 */
export async function pollDocumentUntilReady(
  documentId: string,
  options?: {
    intervalMs?: number;
    maxAttempts?: number;
    onStatusUpdate?: (status: DocumentStatusResponse) => void;
    signal?: AbortSignal;
  }
): Promise<DocumentStatusResponse> {
  const intervalMs = options?.intervalMs ?? 1500;
  const maxAttempts = options?.maxAttempts ?? 60; // Up to 90 seconds
  let attempts = 0;

  while (attempts < maxAttempts) {
    if (options?.signal?.aborted) {
      throw new DOMException('Polling aborted', 'AbortError');
    }

    try {
      const res = await getDocumentStatusApi(documentId);
      if (res.success && res.data) {
        options?.onStatusUpdate?.(res.data);
        if (res.data.status === 'READY') {
          return res.data;
        }
        if (res.data.status === 'FAILED') {
          throw new Error('Document processing failed during embedding.');
        }
      }
    } catch (err: any) {
      if (err?.message?.includes('failed during embedding')) {
        throw err;
      }
      // Transient network or polling error, continue
    }

    attempts++;
    await new Promise((r) => setTimeout(r, intervalMs));
  }

  throw new Error('Document embedding timed out. The document may still finish in the background.');
}

export interface UploadFileOptions {
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * Directly upload file to S3 using the presigned URL
 */
export function uploadFileToPresignedUrl(
  uploadUrl: string,
  file: File,
  options?: UploadFileOptions
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);

    // S3 presigned URL requires exact Content-Type header matching the presigned request
    const contentType = file.type || 'application/octet-stream';
    xhr.setRequestHeader('Content-Type', contentType);

    if (options?.signal) {
      options.signal.addEventListener('abort', () => {
        xhr.abort();
        reject(new DOMException('Upload aborted', 'AbortError'));
      });
    }

    if (xhr.upload && options?.onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percent = Math.round((event.loaded / event.total) * 100);
          options.onProgress?.(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Storage upload failed with status ${xhr.status} (${xhr.statusText})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error occurred while uploading document to storage.'));
    };

    xhr.send(file);
  });
}
