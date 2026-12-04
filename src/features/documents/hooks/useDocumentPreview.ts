import { useEffect, useState } from 'react';
import { getDocumentContent } from '@/core/api/documents';

type PreviewState = { status: 'loading' | 'error'; url: null; blob: null } | { status: 'ready'; url: string; blob: Blob };

/**
 * The decrypted content as an in-memory blob URL (no disk cache, no third-party viewer),
 * revoked as soon as the preview closes.
 */
export function useDocumentPreview(documentId: string | null, version?: string) {
    const [state, setState] = useState<PreviewState>({ status: 'loading', url: null, blob: null });
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!documentId) return undefined;
        let cancelled = false;
        let url: string | null = null;
        setState({ status: 'loading', url: null, blob: null });
        getDocumentContent(documentId)
            .then((blob) => {
                if (cancelled) return;
                url = URL.createObjectURL(blob);
                setState({ status: 'ready', url, blob });
            })
            .catch(() => {
                if (!cancelled) setState({ status: 'error', url: null, blob: null });
            });
        return () => {
            cancelled = true;
            if (url) URL.revokeObjectURL(url);
        };
    }, [documentId, version, attempt]);

    return { ...state, retry: () => setAttempt((n) => n + 1) };
}
