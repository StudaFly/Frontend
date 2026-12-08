import { describe, expect, it } from 'vitest';
import i18n from '@/core/i18n';
import type { UserDocument } from '@/core/api/documents';
import {
    documentErrorMessage,
    downloadName,
    formatFileSize,
    groupByCategory,
    matchesSearch,
    statusInfo,
    stripExtension,
    validateFile,
} from '@/features/documents/utils';

const t = i18n.getFixedT('fr');

const doc = (fields: Partial<UserDocument>): UserDocument => ({
    id: 'd',
    mobilityId: 'm',
    checklistTaskId: null,
    displayName: 'Doc',
    originalFilename: 'doc.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 1,
    sha256: 'x',
    category: 'identity',
    expiresAt: null,
    status: 'no_expiry',
    daysUntilExpiry: null,
    createdAt: '2027-01-01T00:00:00Z',
    updatedAt: '2027-01-01T00:00:00Z',
    ...fields,
});

describe('documents utils', () => {
    it('formats sizes and names', () => {
        expect(formatFileSize(500)).toBe('1 Ko');
        expect(formatFileSize(2.4 * 1024 * 1024)).toBe('2,4 Mo');
        expect(stripExtension('Passeport.JPG')).toBe('Passeport');
        expect(downloadName(doc({ displayName: 'Visa', mimeType: 'image/png' }))).toBe('Visa.png');
        expect(downloadName(doc({ displayName: 'Visa' }))).toBe('Visa.pdf');
    });

    it('describes the status with a text', () => {
        expect(statusInfo('expired', -1, t)).toEqual({ label: 'Expiré', hint: 'Expiré', tone: 'red' });
        expect(statusInfo('expiring_soon', 12, t).hint).toBe('Expire dans 12 j');
        expect(statusInfo('expiring_soon', 1, t).hint).toBe('Expire demain');
        expect(statusInfo('expiring_soon', 0, t).hint).toBe("Expire aujourd'hui");
        expect(statusInfo('valid', 300, t)).toEqual({ label: 'Valide', hint: null, tone: 'green' });
    });

    it('searches and groups like the mobile app', () => {
        const documents = [
            doc({ id: 'a', displayName: 'Carte européenne', category: 'insurance' }),
            doc({ id: 'old', displayName: 'Passeport', createdAt: '2026-01-01T00:00:00Z' }),
            doc({ id: 'new', displayName: 'Carte d’identité', createdAt: '2027-02-01T00:00:00Z' }),
        ];
        expect(matchesSearch(documents[0], 'EUROPEENNE')).toBe(true);
        expect(groupByCategory(documents).map((s) => s.category)).toEqual(['identity', 'visa_admin', 'insurance', 'university']);
        expect(groupByCategory(documents)[0].documents.map((d) => d.id)).toEqual(['new', 'old']);
        expect(groupByCategory(documents, 'carte').map((s) => s.category)).toEqual(['identity', 'insurance']);
    });

    it('checks a file before sending it', () => {
        const pdf = new File(['x'], 'a.pdf', { type: 'application/pdf' });
        expect(validateFile(pdf, 10, t)).toBeNull();
        expect(validateFile(new File(['x'], 'a.docx', { type: 'application/msword' }), 10, t)).toMatch(/Format non pris en charge/);
        expect(validateFile(new File(['x'.repeat(2048)], 'b.png', { type: 'image/png' }), 1024, t)).toBe(
            'Ce fichier fait 2 Ko : la limite est de 1 Ko.',
        );
    });

    it('explains the API errors', () => {
        const error = (status: number) => ({ isAxiosError: true, response: { status, data: { error: { message: 'Message serveur' } } } });
        expect(documentErrorMessage(error(409), t)).toMatch(/stockage est plein/);
        expect(documentErrorMessage(error(413), t)).toBe('Ce fichier est trop volumineux.');
        expect(documentErrorMessage(error(400), t)).toBe('Message serveur');
    });
});
