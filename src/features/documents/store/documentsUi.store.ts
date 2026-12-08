import { create } from 'zustand';

/** Page state kept while browsing the student space (search, open preview). */
interface DocumentsUiState {
    query: string;
    previewId: string | null;
    setQuery: (query: string) => void;
    openPreview: (documentId: string) => void;
    closePreview: () => void;
}

export const useDocumentsUi = create<DocumentsUiState>((set) => ({
    query: '',
    previewId: null,
    setQuery: (query) => set({ query }),
    openPreview: (previewId) => set({ previewId }),
    closePreview: () => set({ previewId: null }),
}));
