import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    deleteDocument,
    getDocumentsUsage,
    listDocuments,
    markTaskDone,
    updateDocument,
    uploadDocument,
    type UpdateDocumentPayload,
    type UploadDocumentPayload,
    type UserDocument,
} from '@/core/api/documents';
import { groupByCategory } from '../utils';

export const DOCUMENTS_QUERY_KEY = 'documents';

export function useDocuments(mobilityId: string | undefined, query = '') {
    const result = useQuery({
        queryKey: [DOCUMENTS_QUERY_KEY, 'list', mobilityId],
        queryFn: () => listDocuments(mobilityId!),
        enabled: !!mobilityId,
    });
    const documents = useMemo(() => result.data ?? [], [result.data]);
    const sections = useMemo(() => groupByCategory(documents, query), [documents, query]);
    return { ...result, documents, sections };
}

export function useDocumentsUsage() {
    return useQuery({
        queryKey: [DOCUMENTS_QUERY_KEY, 'usage'],
        queryFn: async () => (await getDocumentsUsage()).data.data,
    });
}

interface UploadVariables extends UploadDocumentPayload {
    mobilityId: string;
    /** The linked task is marked as done once the document is stored. */
    completeTask?: boolean;
}

export function useDocumentMutations() {
    const queryClient = useQueryClient();
    const [progress, setProgress] = useState(0);
    const refresh = () => queryClient.invalidateQueries({ queryKey: [DOCUMENTS_QUERY_KEY] });

    const upload = useMutation({
        mutationFn: async ({ mobilityId, completeTask, ...payload }: UploadVariables) => {
            setProgress(0);
            const { data } = await uploadDocument(mobilityId, payload, setProgress);
            // The document is stored even if the task update fails.
            if (completeTask && payload.checklistTaskId) await markTaskDone(payload.checklistTaskId).catch(() => undefined);
            return data.data;
        },
        onSuccess: () => void refresh(),
    });

    const update = useMutation({
        mutationFn: async ({ id, payload }: { id: string; payload: UpdateDocumentPayload }) =>
            (await updateDocument(id, payload)).data.data,
        onSuccess: () => void refresh(),
    });

    const remove = useMutation({
        mutationFn: (document: UserDocument) => deleteDocument(document.id),
        onSuccess: () => void refresh(),
    });

    return { upload, update, remove, progress };
}
