import apiClient from './client';
import type { ApiResponse, Paginated } from './types';

export type DocumentCategory = 'identity' | 'visa_admin' | 'insurance' | 'university' | 'other';
export type DocumentStatus = 'valid' | 'expiring_soon' | 'expired' | 'no_expiry';

/** A student's document (metadata only: the content is fetched separately). */
export interface UserDocument {
    id: string;
    mobilityId: string;
    checklistTaskId: string | null;
    displayName: string;
    originalFilename: string;
    mimeType: string;
    sizeBytes: number;
    sha256: string;
    category: DocumentCategory;
    expiresAt: string | null;
    status: DocumentStatus;
    daysUntilExpiry: number | null;
    createdAt: string;
    updatedAt: string;
}

export interface DocumentUsage {
    usedBytes: number;
    quotaBytes: number;
    maxFileBytes: number;
    count: number;
}

export interface UploadDocumentPayload {
    file: File;
    category: DocumentCategory;
    displayName: string;
    expiresAt?: string | null;
    checklistTaskId?: string | null;
}

export interface UpdateDocumentPayload {
    displayName?: string;
    category?: DocumentCategory;
    expiresAt?: string | null;
    checklistTaskId?: string | null;
}

/** Largest page the API accepts: a student's whole space fits in one or two pages. */
const PAGE_SIZE = 200;
const LONG_TIMEOUT_MS = 120_000;

/** Every document of the mobility. */
export async function listDocuments(mobilityId: string): Promise<UserDocument[]> {
    const documents: UserDocument[] = [];
    for (let page = 1; ; page += 1) {
        const { data } = await apiClient.get<Paginated<UserDocument>>(`/mobilities/${mobilityId}/documents`, {
            params: { page, perPage: PAGE_SIZE },
        });
        documents.push(...data.data);
        if (documents.length >= data.total || data.data.length === 0) return documents;
    }
}

export const getDocument = (documentId: string) =>
    apiClient.get<ApiResponse<UserDocument>>(`/documents/${documentId}`);

export const getDocumentsUsage = () => apiClient.get<ApiResponse<DocumentUsage>>('/documents/usage');

export function uploadDocument(
    mobilityId: string,
    payload: UploadDocumentPayload,
    onProgress?: (progress: number) => void,
) {
    const form = new FormData();
    form.append('file', payload.file);
    form.append('category', payload.category);
    form.append('displayName', payload.displayName);
    // Optional fields are omitted, never sent empty (the API validates the date).
    if (payload.expiresAt) form.append('expiresAt', payload.expiresAt);
    if (payload.checklistTaskId) form.append('checklistTaskId', payload.checklistTaskId);

    return apiClient.post<ApiResponse<UserDocument>>(`/mobilities/${mobilityId}/documents`, form, {
        // The browser sets the multipart boundary itself.
        headers: { 'Content-Type': undefined },
        timeout: LONG_TIMEOUT_MS,
        onUploadProgress: (event) => {
            if (onProgress && event.total) onProgress(Math.min(1, event.loaded / event.total));
        },
    });
}

export const updateDocument = (documentId: string, payload: UpdateDocumentPayload) =>
    apiClient.patch<ApiResponse<UserDocument>>(`/documents/${documentId}`, payload);

export const deleteDocument = (documentId: string) => apiClient.delete(`/documents/${documentId}`);

/** The decrypted content, kept in memory only (never cached: Cache-Control no-store). */
export async function getDocumentContent(documentId: string): Promise<Blob> {
    const { data } = await apiClient.get<Blob>(`/documents/${documentId}/content`, {
        responseType: 'blob',
        timeout: LONG_TIMEOUT_MS,
    });
    return data;
}

/** "Done by adding this document": idempotent, unlike the /complete toggle. */
export const markTaskDone = (taskId: string) => apiClient.patch(`/tasks/${taskId}`, { isCompleted: true });
