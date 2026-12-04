import type { DocumentCategory } from '@/core/api/documents';

/** Display order of the sections (same as the mobile app). */
export const DOCUMENT_CATEGORIES: DocumentCategory[] = ['identity', 'visa_admin', 'insurance', 'university', 'other'];

export const DOCUMENT_CATEGORY_META: Record<
    DocumentCategory,
    { emoji: string; badge: string; chip: string; suggestsExpiry: boolean }
> = {
    identity: { emoji: '🪪', badge: 'bg-blue-100 text-blue-700', chip: 'bg-blue-600', suggestsExpiry: true },
    visa_admin: { emoji: '📋', badge: 'bg-violet-100 text-violet-700', chip: 'bg-violet-600', suggestsExpiry: true },
    insurance: { emoji: '🛡', badge: 'bg-green-100 text-green-700', chip: 'bg-green-600', suggestsExpiry: true },
    university: { emoji: '🎓', badge: 'bg-amber-100 text-amber-700', chip: 'bg-amber-600', suggestsExpiry: false },
    other: { emoji: '📁', badge: 'bg-gray-100 text-gray-700', chip: 'bg-gray-600', suggestsExpiry: false },
};

export const ACCEPTED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const ACCEPT_ATTRIBUTE = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
export const DEFAULT_MAX_FILE_BYTES = 15 * 1024 * 1024;
export const NAME_MAX_LENGTH = 120;
