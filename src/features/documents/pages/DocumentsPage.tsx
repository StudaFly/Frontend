import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Plus, Search, Upload } from 'lucide-react';
import { Button, PageHeader } from '@/components/ui';
import { getDocument, type DocumentCategory, type UserDocument } from '@/core/api/documents';
import { useActiveMobility } from '@/core/hooks/useActiveMobility';
import { CategorySection } from '../components/CategorySection';
import { DocumentPreviewDialog } from '../components/DocumentPreviewDialog';
import { UploadDialog, type UploadContext } from '../components/UploadDialog';
import { DEFAULT_MAX_FILE_BYTES, DOCUMENT_CATEGORIES } from '../constants';
import { DOCUMENTS_QUERY_KEY, useDocuments, useDocumentsUsage } from '../hooks/useDocuments';
import { useDocumentsUi } from '../store/documentsUi.store';
import { formatFileSize } from '../utils';

function isCategory(value: string | null): value is DocumentCategory {
    return !!value && (DOCUMENT_CATEGORIES as string[]).includes(value);
}

export default function DocumentsPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const { mobility, isLoading: mobilityLoading, hasNoMobility } = useActiveMobility();
    const { query, setQuery, previewId, openPreview, closePreview } = useDocumentsUi();
    const { sections, documents, isLoading, isError, isSuccess, refetch } = useDocuments(mobility?.id, query);
    const { data: usage } = useDocumentsUsage();
    const maxBytes = usage?.maxFileBytes ?? DEFAULT_MAX_FILE_BYTES;

    const [uploading, setUploading] = useState<{ file: File | null; context: UploadContext } | null>(null);
    const [dragging, setDragging] = useState(false);

    // Links from the checklist (?upload=1&taskId=…) and from a notification (?open=<id>).
    useEffect(() => {
        if (params.get('upload') === '1') {
            const category = params.get('category');
            setUploading({
                file: null,
                context: {
                    category: isCategory(category) ? category : undefined,
                    taskId: params.get('taskId') ?? undefined,
                    taskTitle: params.get('taskTitle') ?? undefined,
                },
            });
            setParams({}, { replace: true });
        }
        const open = params.get('open');
        if (open) {
            openPreview(open);
            setParams({}, { replace: true });
        }
    }, [params, setParams, openPreview]);

    // A document of another mobility (notification link) is fetched on its own.
    const listed = previewId ? documents.find((d) => d.id === previewId) : undefined;
    const single = useQuery({
        queryKey: [DOCUMENTS_QUERY_KEY, 'detail', previewId],
        queryFn: async () => (await getDocument(previewId!)).data.data,
        enabled: !!previewId && isSuccess && !listed,
        retry: false,
    });
    const previewed = listed ?? (single.data?.id === previewId ? single.data : undefined);
    useEffect(() => {
        if (single.isError) closePreview(); // deleted since: nothing to open
    }, [single.isError, closePreview]);

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && mobility) setUploading({ file, context: {} });
    };

    const uploaded = useCallback(
        (document: UserDocument) => {
            const fromTask = !!uploading?.context.taskId;
            setUploading(null);
            if (fromTask) navigate('/checklist');
            else openPreview(document.id);
        },
        [uploading, navigate, openPreview],
    );

    if (mobilityLoading) return <div className="mx-auto max-w-4xl px-4 py-10 text-gray-500">…</div>;

    return (
        <div
            className="relative mx-auto min-h-[calc(100vh-100px)] max-w-4xl px-4 py-8 sm:px-6"
            onDragOver={(e) => {
                if (!mobility || !e.dataTransfer.types.includes('Files')) return;
                e.preventDefault();
                setDragging(true);
            }}
            onDragLeave={(e) => {
                if (e.currentTarget === e.target) setDragging(false);
            }}
            onDrop={onDrop}
        >
            <PageHeader
                title={t('documents.title')}
                subtitle={
                    <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5" aria-hidden /> {t('documents.subtitle')}
                    </span>
                }
                actions={
                    mobility && (
                        <Button onClick={() => setUploading({ file: null, context: {} })}>
                            <Plus className="h-4 w-4" aria-hidden /> {t('documents.add')}
                        </Button>
                    )
                }
            />

            {hasNoMobility ? (
                <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-100">
                    <p className="text-gray-600">{t('documents.no_mobility')}</p>
                    <Link to="/mobility/new" className="mt-4 inline-block font-semibold text-primary-light hover:underline">
                        {t('documents.create_mobility')}
                    </Link>
                </div>
            ) : isError ? (
                <div className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-100" role="alert">
                    <p className="text-gray-600">{t('documents.load_error')}</p>
                    <Button variant="outline" className="mt-4" onClick={() => void refetch()}>
                        {t('documents.retry')}
                    </Button>
                </div>
            ) : isLoading ? (
                <div className="space-y-2" aria-busy="true">
                    {[0, 1, 2, 3].map((i) => (
                        <div key={i} className="h-16 animate-pulse rounded-xl bg-gray-200" />
                    ))}
                </div>
            ) : (
                <>
                    {documents.length > 0 && (
                        <label className="relative mb-6 block">
                            <span className="sr-only">{t('documents.search_placeholder')}</span>
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder={t('documents.search_placeholder')}
                                className="min-h-[44px] w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-primary-light focus:outline-none focus:ring-1 focus:ring-primary-light"
                            />
                        </label>
                    )}
                    {sections.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
                            {t('documents.no_results', { query: query.trim() })}
                        </p>
                    ) : (
                        <div className="space-y-6">
                            {sections.map((section) => (
                                <CategorySection key={section.category} section={section} onOpen={(d) => openPreview(d.id)} />
                            ))}
                        </div>
                    )}
                    {usage && (
                        <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-gray-500">
                            <Lock className="h-3 w-3" aria-hidden />
                            {t('documents.usage', { used: formatFileSize(usage.usedBytes), quota: formatFileSize(usage.quotaBytes) })}
                        </p>
                    )}
                </>
            )}

            {dragging && (
                <div className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary-light bg-blue-50/90">
                    <Upload className="h-8 w-8 text-primary-light" aria-hidden />
                    <p className="font-semibold text-primary-dark">{t('documents.drop_here')}</p>
                </div>
            )}

            {uploading && mobility && (
                <UploadDialog
                    mobilityId={mobility.id}
                    initialFile={uploading.file}
                    context={uploading.context}
                    maxBytes={maxBytes}
                    onClose={() => setUploading(null)}
                    onUploaded={uploaded}
                />
            )}
            {previewed && <DocumentPreviewDialog document={previewed} onClose={closePreview} />}
        </div>
    );
}
