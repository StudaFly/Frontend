import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { AxiosRequestConfig } from 'axios';

vi.mock('@/core/api/client', () => ({
    default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import apiClient from '@/core/api/client';
import {
    deleteDocument,
    getDocumentContent,
    listDocuments,
    markTaskDone,
    updateDocument,
    uploadDocument,
} from '@/core/api/documents';
import { exportArchive } from '@/core/api/users';

const api = apiClient as unknown as Record<'get' | 'post' | 'patch' | 'delete', Mock>;

beforeEach(() => {
    vi.clearAllMocks();
});

describe('documents API', () => {
    it('lists every page of a mobility', async () => {
        api.get
            .mockResolvedValueOnce({ data: { data: [{ id: '1' }, { id: '2' }], total: 3, page: 1, perPage: 2 } })
            .mockResolvedValueOnce({ data: { data: [{ id: '3' }], total: 3, page: 2, perPage: 2 } });

        const documents = await listDocuments('m1');

        expect(documents.map((d) => d.id)).toEqual(['1', '2', '3']);
        expect(api.get).toHaveBeenLastCalledWith('/mobilities/m1/documents', { params: { page: 2, perPage: 200 } });
    });

    it('stops on an empty page', async () => {
        api.get.mockResolvedValueOnce({ data: { data: [], total: 4, page: 1, perPage: 200 } });
        expect(await listDocuments('m1')).toEqual([]);
    });

    it('uploads a multipart form without the optional empty fields, with progress', async () => {
        api.post.mockImplementation((_url: string, _form: unknown, config: AxiosRequestConfig) => {
            config.onUploadProgress?.({ loaded: 25, total: 100 } as never);
            config.onUploadProgress?.({ loaded: 25 } as never);
            return Promise.resolve({ data: { data: { id: 'new' } } });
        });
        const onProgress = vi.fn();
        const file = new File(['%PDF'], 'passeport.pdf', { type: 'application/pdf' });

        await uploadDocument('m1', { file, category: 'identity', displayName: 'Passeport', expiresAt: null }, onProgress);

        const [url, form, config] = api.post.mock.calls[0];
        expect(url).toBe('/mobilities/m1/documents');
        expect([...(form as FormData).keys()]).toEqual(['file', 'category', 'displayName']);
        expect((form as FormData).get('file')).toBe(file);
        expect((config as AxiosRequestConfig).headers).toEqual({ 'Content-Type': undefined });
        expect(onProgress).toHaveBeenCalledOnce();
        expect(onProgress).toHaveBeenCalledWith(0.25);
    });

    it('sends the expiry date and the task when given', async () => {
        api.post.mockResolvedValue({ data: { data: { id: 'new' } } });
        const file = new File(['x'], 'v.png', { type: 'image/png' });

        await uploadDocument('m1', { file, category: 'visa_admin', displayName: 'Visa', expiresAt: '2030-01-01', checklistTaskId: 't1' });

        const form = api.post.mock.calls[0][1] as FormData;
        expect(form.get('expiresAt')).toBe('2030-01-01');
        expect(form.get('checklistTaskId')).toBe('t1');
    });

    it('updates, deletes, reads the content as a blob and completes a task', async () => {
        const blob = new Blob(['x']);
        api.get.mockResolvedValue({ data: blob });
        api.patch.mockResolvedValue({ data: { data: {} } });
        api.delete.mockResolvedValue({});

        await updateDocument('d1', { displayName: 'B' });
        await deleteDocument('d1');
        expect(await getDocumentContent('d1')).toBe(blob);
        await markTaskDone('t1');

        expect(api.patch).toHaveBeenCalledWith('/documents/d1', { displayName: 'B' });
        expect(api.delete).toHaveBeenCalledWith('/documents/d1');
        expect(api.get).toHaveBeenCalledWith('/documents/d1/content', expect.objectContaining({ responseType: 'blob' }));
        expect(api.patch).toHaveBeenCalledWith('/tasks/t1', { isCompleted: true });
    });

    it('names the export archive after the server, or the date', async () => {
        const blob = new Blob(['zip']);
        api.get.mockResolvedValueOnce({ data: blob, headers: { 'content-disposition': 'attachment; filename="studafly-export-2027-01-15.zip"' } });
        expect(await exportArchive()).toEqual({ blob, filename: 'studafly-export-2027-01-15.zip' });

        api.get.mockResolvedValueOnce({ data: blob, headers: {} });
        expect((await exportArchive()).filename).toMatch(/^studafly-export-\d{4}-\d{2}-\d{2}\.zip$/);
        expect(api.get).toHaveBeenCalledWith('/users/me/export/archive', expect.objectContaining({ responseType: 'blob' }));
    });
});
