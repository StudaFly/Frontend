/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement } from 'react';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
const mobilityState = vi.hoisted(() => ({
    value: { mobility: { id: 'm1' } as { id: string } | undefined, isLoading: false, hasNoMobility: false },
}));
vi.mock('@/core/hooks/useActiveMobility', () => ({ useActiveMobility: () => mobilityState.value }));
vi.mock('@/core/api/documents', () => ({
    listDocuments: vi.fn(),
    getDocument: vi.fn(),
    getDocumentsUsage: vi.fn(),
    uploadDocument: vi.fn(),
    updateDocument: vi.fn(),
    deleteDocument: vi.fn(),
    getDocumentContent: vi.fn(),
    markTaskDone: vi.fn(),
}));

import { toast } from 'sonner';
import * as api from '@/core/api/documents';
import type { UserDocument } from '@/core/api/documents';
import DocumentsPage from '@/features/documents/pages/DocumentsPage';
import { TaskItem } from '@/features/checklist/components/TaskItem';
import { useDocumentsUi } from '@/features/documents/store/documentsUi.store';

const doc = (fields: Partial<UserDocument> = {}): UserDocument => ({
    id: 'doc-1',
    mobilityId: 'm1',
    checklistTaskId: null,
    displayName: 'Passeport',
    originalFilename: 'passeport.pdf',
    mimeType: 'application/pdf',
    sizeBytes: 2.4 * 1024 * 1024,
    sha256: 'abc',
    category: 'identity',
    expiresAt: null,
    status: 'no_expiry',
    daysUntilExpiry: null,
    createdAt: '2027-01-15T10:00:00Z',
    updatedAt: '2027-01-15T10:00:00Z',
    ...fields,
});

function Location() {
    const location = useLocation();
    return <span data-testid="location">{location.pathname + location.search}</span>;
}

function renderAt(url: string, ui: ReactElement = <DocumentsPage />) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <MemoryRouter initialEntries={[url]}>
                <Routes>
                    <Route path="*" element={<>{ui}<Location /></>} />
                </Routes>
            </MemoryRouter>
        </QueryClientProvider>,
    );
}

const pdf = () => new File(['%PDF-1.7'], 'Attestation assurance.pdf', { type: 'application/pdf' });

beforeEach(() => {
    vi.clearAllMocks();
    mobilityState.value = { mobility: { id: 'm1' }, isLoading: false, hasNoMobility: false };
    useDocumentsUi.setState({ query: '', previewId: null });
    vi.mocked(api.getDocumentsUsage).mockResolvedValue({
        data: { data: { usedBytes: 5 * 1024 * 1024, quotaBytes: 250 * 1024 * 1024, maxFileBytes: 15 * 1024 * 1024, count: 1 } },
    } as any);
    vi.mocked(api.getDocumentContent).mockResolvedValue(new Blob(['%PDF'], { type: 'application/pdf' }));
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:preview'), revokeObjectURL: vi.fn() });
});

describe('DocumentsPage', () => {
    it('lists the documents by category with their status in words', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([
            doc(),
            doc({ id: 'doc-2', displayName: 'Visa', category: 'visa_admin', status: 'expiring_soon', daysUntilExpiry: 12, mimeType: 'image/jpeg' }),
        ]);
        renderAt('/documents');

        expect(await screen.findByText('Passeport')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Identité' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Assurance' })).toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Autre' })).not.toBeInTheDocument();
        expect(screen.getByText(/Expire dans 12 j/)).toBeInTheDocument();
        expect(screen.getAllByText('Bientôt expiré').length).toBeGreaterThan(0);
        expect(await screen.findByText('5,0 Mo utilisés sur 250,0 Mo')).toBeInTheDocument();
    });

    it('searches locally', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([doc(), doc({ id: 'doc-2', displayName: 'Visa', category: 'visa_admin' })]);
        renderAt('/documents');
        await screen.findByText('Passeport');

        await userEvent.type(screen.getByPlaceholderText('Rechercher un document...'), 'visa');
        expect(screen.queryByText('Passeport')).not.toBeInTheDocument();
        expect(screen.getByText('Visa')).toBeInTheDocument();

        await userEvent.type(screen.getByPlaceholderText('Rechercher un document...'), 'zzz');
        expect(screen.getByText('Aucun document ne correspond à « visazzz ».')).toBeInTheDocument();
    });

    it('asks to create a mobility first', () => {
        mobilityState.value = { mobility: undefined, isLoading: false, hasNoMobility: true };
        renderAt('/documents');
        expect(screen.getByRole('link', { name: 'Créer ma mobilité' })).toHaveAttribute('href', '/mobility/new');
        expect(screen.queryByRole('button', { name: /Ajouter un document/ })).not.toBeInTheDocument();
    });

    it('offers a retry when the list fails', async () => {
        vi.mocked(api.listDocuments).mockRejectedValueOnce(new Error('down')).mockResolvedValue([]);
        renderAt('/documents');
        await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }));
        await waitFor(() => expect(api.listDocuments).toHaveBeenCalledTimes(2));
    });

    it('adds a document chosen with the button, then opens it', async () => {
        const added = doc({ id: 'new', displayName: 'Assurance', category: 'insurance' });
        vi.mocked(api.listDocuments).mockResolvedValueOnce([]).mockResolvedValue([added]);
        vi.mocked(api.getDocument).mockResolvedValue({ data: { data: added } } as any);
        vi.mocked(api.uploadDocument).mockImplementation((_m, _p, onProgress) => {
            onProgress?.(0.5);
            return Promise.resolve({ data: { data: doc({ id: 'new', displayName: 'Assurance' }) } } as any);
        });
        renderAt('/documents');

        await userEvent.click(await screen.findByRole('button', { name: /Ajouter un document/ }));
        const dialog = screen.getByRole('dialog', { name: 'Nouveau document' });
        await userEvent.upload(within(dialog).getByLabelText('Choisir un fichier'), pdf());

        const name = within(dialog).getByLabelText('Nom du document');
        expect(name).toHaveValue('Attestation assurance');
        await userEvent.clear(name);
        await userEvent.type(name, 'Assurance');
        await userEvent.click(within(dialog).getByLabelText(/Assurance$/));
        expect(within(dialog).getByText(/Conseillé/)).toBeInTheDocument();
        await userEvent.click(within(dialog).getByLabelText("Ce document a une date d'expiration"));
        await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

        await waitFor(() =>
            expect(api.uploadDocument).toHaveBeenCalledWith(
                'm1',
                expect.objectContaining({
                    displayName: 'Assurance',
                    category: 'insurance',
                    expiresAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
                    checklistTaskId: null,
                }),
                expect.any(Function),
            ),
        );
        expect(toast.success).toHaveBeenCalledWith('Document ajouté et chiffré');
        expect(await screen.findByRole('dialog', { name: 'Assurance' })).toBeInTheDocument();
    });

    it('refuses a file that is not a PDF, JPEG or PNG', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([]);
        renderAt('/documents');
        await userEvent.click(await screen.findByRole('button', { name: /Ajouter un document/ }));
        const dialog = screen.getByRole('dialog');

        fireEvent.change(within(dialog).getByLabelText('Choisir un fichier'), {
            target: { files: [new File(['x'], 'cv.docx', { type: 'application/msword' })] },
        });

        expect(within(dialog).getByRole('alert')).toHaveTextContent('Format non pris en charge');
        expect(within(dialog).getByRole('button', { name: 'Enregistrer' })).toBeDisabled();
    });

    it('takes a file dropped on the page', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([]);
        const { container } = renderAt('/documents');
        await screen.findByRole('heading', { name: 'Identité' });
        const page = container.firstElementChild as HTMLElement;

        fireEvent.dragOver(page, { dataTransfer: { types: ['Files'], files: [] } });
        expect(screen.getByText("Dépose ton fichier pour l'ajouter")).toBeInTheDocument();
        fireEvent.drop(page, { dataTransfer: { types: ['Files'], files: [pdf()] } });

        expect(within(screen.getByRole('dialog')).getByLabelText('Nom du document')).toHaveValue('Attestation assurance');
    });

    it('comes from a checklist task: prefilled, task completed, back to the checklist', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([]);
        vi.mocked(api.uploadDocument).mockResolvedValue({ data: { data: doc({ id: 'new' }) } } as any);
        vi.mocked(api.markTaskDone).mockResolvedValue({} as any);
        renderAt('/documents?upload=1&category=identity&taskId=t1&taskTitle=Scanner%20son%20passeport');

        const dialog = await screen.findByRole('dialog', { name: 'Nouveau document' });
        await userEvent.upload(within(dialog).getByLabelText('Choisir un fichier'), pdf());
        expect(within(dialog).getByText('Lié à la tâche « Scanner son passeport »')).toBeInTheDocument();
        expect(within(dialog).getByLabelText(/Identité$/)).toBeChecked();
        await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

        await waitFor(() => expect(api.markTaskDone).toHaveBeenCalledWith('t1'));
        expect(api.uploadDocument).toHaveBeenCalledWith('m1', expect.objectContaining({ checklistTaskId: 't1' }), expect.any(Function));
        await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/checklist'));
    });

    it('reports a failed upload', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([]);
        vi.mocked(api.uploadDocument).mockRejectedValue({ isAxiosError: true, response: { status: 409, data: {} } });
        renderAt('/documents');
        await userEvent.click(await screen.findByRole('button', { name: /Ajouter un document/ }));
        const dialog = screen.getByRole('dialog');
        await userEvent.upload(within(dialog).getByLabelText('Choisir un fichier'), pdf());
        await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));

        await waitFor(() =>
            expect(toast.error).toHaveBeenCalledWith("Le document n'a pas été ajouté", {
                description: 'Ton espace de stockage est plein. Supprime un document pour en ajouter un autre.',
            }),
        );
    });

    it('previews, downloads, edits and deletes a document', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([doc({ status: 'expired', expiresAt: '2027-01-01', daysUntilExpiry: -3 })]);
        vi.mocked(api.updateDocument).mockResolvedValue({ data: { data: doc({ displayName: 'Passeport 2' }) } } as any);
        vi.mocked(api.deleteDocument).mockResolvedValue({} as any);
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
        renderAt('/documents');

        await userEvent.click(await screen.findByRole('button', { name: /Passeport/ }));
        const dialog = screen.getByRole('dialog', { name: 'Passeport' });
        expect(await within(dialog).findByTitle('Passeport')).toHaveAttribute('src', 'blob:preview');
        expect(within(dialog).getByText(/Pense à le renouveler/)).toBeInTheDocument();

        await userEvent.click(within(dialog).getByRole('button', { name: 'Télécharger' }));
        expect((click.mock.instances[0] as unknown as HTMLAnchorElement).download).toBe('Passeport.pdf');
        click.mockRestore();

        await userEvent.click(within(dialog).getByRole('button', { name: 'Modifier' }));
        const name = within(dialog).getByLabelText('Nom du document');
        await userEvent.clear(name);
        await userEvent.type(name, 'Passeport 2');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Enregistrer' }));
        await waitFor(() => expect(api.updateDocument).toHaveBeenCalledWith('doc-1', { displayName: 'Passeport 2' }));

        await userEvent.click(await within(dialog).findByRole('button', { name: 'Supprimer' }));
        const confirm = screen.getByRole('dialog', { name: 'Supprimer le document ?' });
        await userEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }));
        await waitFor(() => expect(api.deleteDocument).toHaveBeenCalledWith('doc-1'));
        expect(toast.success).toHaveBeenCalledWith('Document supprimé');
    });

    it('opens the document of a notification, even from another mobility', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([]);
        vi.mocked(api.getDocument).mockResolvedValue({ data: { data: doc({ id: 'old', mobilityId: 'm0', mimeType: 'image/png', displayName: 'Ancien visa' }) } } as any);
        renderAt('/documents?open=old');

        const dialog = await screen.findByRole('dialog', { name: 'Ancien visa' });
        expect(await within(dialog).findByAltText('Ancien visa')).toHaveAttribute('src', 'blob:preview');
    });

    it('closes the preview and frees the memory', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([doc()]);
        renderAt('/documents?open=doc-1');
        const dialog = await screen.findByRole('dialog', { name: 'Passeport' });
        await within(dialog).findByTitle('Passeport');

        act(() => fireEvent.keyDown(document, { key: 'Escape' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview');
    });

    it('shows an error with a retry when the content cannot be read', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([doc()]);
        vi.mocked(api.getDocumentContent).mockRejectedValueOnce(new Error('503'));
        renderAt('/documents?open=doc-1');

        const dialog = await screen.findByRole('dialog', { name: 'Passeport' });
        await userEvent.click(await within(dialog).findByRole('button', { name: 'Réessayer' }));
        await waitFor(() => expect(api.getDocumentContent).toHaveBeenCalledTimes(2));
    });
});

describe('Checklist task with a document', () => {
    const task = {
        id: 't1',
        mobilityId: 'm1',
        title: 'Scanner son passeport',
        description: null,
        category: 'admin' as const,
        deadline: null,
        daysUntilDeadline: null,
        isCompleted: false,
        priority: 1 as const,
        source: 'template' as const,
        links: [],
        documentCategory: 'identity' as const,
    };

    it('shows its documents and links to the upload, prefilled', async () => {
        vi.mocked(api.listDocuments).mockResolvedValue([doc({ checklistTaskId: 't1' })]);
        renderAt('/checklist', <TaskItem task={task} onToggle={vi.fn()} />);

        await userEvent.click(screen.getByText('Scanner son passeport'));

        expect(await screen.findByRole('link', { name: 'Ouvrir le document Passeport' })).toHaveAttribute('href', '/documents?open=doc-1');
        const add = screen.getByRole('link', { name: 'Ajouter un autre document' });
        const url = new URL(add.getAttribute('href')!, 'http://x');
        expect(url.pathname).toBe('/documents');
        expect(Object.fromEntries(url.searchParams)).toEqual({ upload: '1', taskId: 't1', taskTitle: 'Scanner son passeport', category: 'identity' });
    });

    it('stays a plain task otherwise', async () => {
        renderAt('/checklist', <TaskItem task={{ ...task, documentCategory: null }} onToggle={vi.fn()} />);
        await userEvent.click(screen.getByText('Scanner son passeport'));
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(api.listDocuments).not.toHaveBeenCalled();
    });
});
