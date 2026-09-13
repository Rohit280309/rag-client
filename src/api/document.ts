import { api } from './api';
import type { ApiResponse } from '../types/auth';
import type { DocumentUploadUrlPayload, DocumentUploadUrlResponse } from '../types/document';

/**
 * Request a presigned S3 upload URL and record the document in database
 */
export async function getDocumentUploadUrlApi(
  payload: DocumentUploadUrlPayload
): Promise<ApiResponse<DocumentUploadUrlResponse>> {
  return api.post<ApiResponse<DocumentUploadUrlResponse>>('/document/upload-documents', payload);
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
