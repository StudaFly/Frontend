import type { TFunction } from 'i18next';
import { getApiErrorMessage, getApiErrorStatus } from '@/core/api/errors';
import type { DocumentCategory, DocumentStatus, UserDocument } from '@/core/api/documents';
import { ACCEPTED_TYPES, DOCUMENT_CATEGORIES } from './constants';

/** "850 Ko", "2,4 Mo" (French units, the app's language). */
export function formatFileSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

/** A date (YYYY-MM-DD or ISO) in the reader's locale: "15 janv. 2027". */
export function formatDate(iso: string, locale = 'fr-FR', month: 'short' | 'long' = 'short'): string {
    const date = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
    return date.toLocaleDateString(locale, { day: 'numeric', month, year: 'numeric' });
}

export interface StatusInfo {
    label: string;
    /** Short text next to the size, when useful. */
    hint: string | null;
    tone: 'green' | 'amber' | 'red';
}

export function statusInfo(status: DocumentStatus, days: number | null, t: TFunction): StatusInfo {
    const label = t(`documents.status.${status}`);
    if (status === 'expired') return { label, hint: label, tone: 'red' };
    if (status === 'expiring_soon') {
        const d = days ?? 0;
        const hint =
            d === 0 ? t('documents.expires_today') : d === 1 ? t('documents.expires_tomorrow') : t('documents.expires_in', { count: d });
        return { label, hint, tone: 'amber' };
    }
    return { label, hint: null, tone: 'green' };
}

function normalize(value: string): string {
    return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Accent and case insensitive, on the name. */
export function matchesSearch(document: UserDocument, query: string): boolean {
    const q = normalize(query.trim());
    return !q || normalize(document.displayName).includes(q);
}

export interface DocumentSection {
    category: DocumentCategory;
    documents: UserDocument[];
}

/** One section per category in display order, newest first; "Autre" only when used; while
 * searching, only the sections with results. */
export function groupByCategory(documents: UserDocument[], query = ''): DocumentSection[] {
    const searching = query.trim().length > 0;
    return DOCUMENT_CATEGORIES.map((category) => ({
        category,
        documents: documents
            .filter((d) => d.category === category && matchesSearch(d, query))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    })).filter((s) => (searching || s.category === 'other' ? s.documents.length > 0 : true));
}

export function stripExtension(name: string): string {
    return name.replace(/\.(pdf|jpe?g|png)$/i, '');
}

export function isPdf(document: Pick<UserDocument, 'mimeType'>): boolean {
    return document.mimeType === 'application/pdf';
}

/** Checks done before sending (the server checks the real content again). */
export function validateFile(file: File, maxBytes: number, t: TFunction): string | null {
    if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) return t('documents.errors.unsupported');
    if (file.size > maxBytes) {
        return t('documents.errors.too_large', { size: formatFileSize(file.size), max: formatFileSize(maxBytes) });
    }
    return null;
}

const ERROR_KEYS: Record<number, string> = {
    404: 'documents.errors.not_found',
    409: 'documents.errors.quota',
    413: 'documents.errors.too_large_server',
    415: 'documents.errors.unsupported',
    429: 'documents.errors.too_many',
    503: 'documents.errors.unavailable',
};

/** A user-facing message for a documents API error (never the technical detail). */
export function documentErrorMessage(error: unknown, t: TFunction): string {
    const status = getApiErrorStatus(error);
    const key = status ? ERROR_KEYS[status] : undefined;
    return key ? t(key, { defaultValue: getApiErrorMessage(error) }) : getApiErrorMessage(error);
}

/** Saves a Blob as a file, then frees its memory. */
export function saveBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function downloadName(document: Pick<UserDocument, 'displayName' | 'mimeType'>): string {
    const ext = document.mimeType === 'application/pdf' ? 'pdf' : document.mimeType === 'image/png' ? 'png' : 'jpg';
    return `${document.displayName}.${ext}`;
}
