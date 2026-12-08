import apiClient from './client';
import type { ApiLocale } from '@/core/i18n/apiLocale';
import type { AccountType, ApiResponse, OrgRole, OrganizationSummary, Premium } from './types';

/** User as returned by the backend (UserRead). */
export interface ApiUser {
    id: string;
    email: string;
    name: string;
    accountType: AccountType;
    orgRole: OrgRole | null;
    organization: OrganizationSummary | null;
    premium: Premium;
    mfaEnabled: boolean;
    /** Deprecated by the backend: use accountType / orgRole / organization / premium. */
    role: 'student' | 'admin' | 'superadmin';
    institutionId: string | null;
    isPremium: boolean;
    emailVerified: boolean;
    oauthProvider: string | null;
    avatarEmoji: string | null;
    phone: string | null;
    enableNotifications: boolean;
    /** Content language (guide, tips, departure day, new tasks); null means French. */
    locale: ApiLocale | null;
    createdAt: string;
}

export interface UpdateMePayload {
    firstName?: string;
    lastName?: string;
    phone?: string;
    enableNotifications?: boolean;
    avatarEmoji?: string;
    locale?: ApiLocale;
}

export const getMe = () => apiClient.get<ApiResponse<ApiUser>>('/users/me');

export const updateMe = (payload: UpdateMePayload) =>
    apiClient.patch<ApiResponse<ApiUser>>('/users/me', payload);

/** RGPD: schedules the deletion of the account (purged after 30 days). */
export const deleteMe = () => apiClient.delete('/users/me');

/** RGPD: every personal data as a JSON file. */
export const exportMe = () => apiClient.get<Record<string, unknown>>('/users/me/export');

/** RGPD: a ZIP with every personal data (JSON) and the decrypted documents. */
export async function exportArchive(): Promise<{ blob: Blob; filename: string }> {
    const response = await apiClient.get<Blob>('/users/me/export/archive', { responseType: 'blob', timeout: 300_000 });
    const disposition = String(response.headers['content-disposition'] ?? '');
    // The header may be hidden cross-origin (CORS): same name as the server's otherwise.
    const fallback = `studafly-export-${new Date().toISOString().slice(0, 10)}.zip`;
    const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? fallback;
    return { blob: response.data, filename };
}

export const leaveOrganization = () => apiClient.delete('/users/me/organization');
