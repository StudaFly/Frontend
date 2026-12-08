import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Download, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Button, ConfirmDialog } from '@/components/ui';
import type { UpdateDocumentPayload, UserDocument } from '@/core/api/documents';
import { DOCUMENT_CATEGORY_META } from '../constants';
import { useDocumentMutations } from '../hooks/useDocuments';
import { useDocumentPreview } from '../hooks/useDocumentPreview';
import { documentErrorMessage, downloadName, formatDate, formatFileSize, isPdf, saveBlob, statusInfo } from '../utils';
import { Dialog } from './Dialog';
import { EditDocumentForm } from './EditDocumentForm';

function Info({ label, value, className = '' }: { label: string; value: string; className?: string }) {
    return (
        <div className="flex justify-between gap-4 py-2 text-sm">
            <dt className="text-gray-500">{label}</dt>
            <dd className={`text-right font-semibold text-primary-dark ${className}`}>{value}</dd>
        </div>
    );
}

/** The document shown in the page (image, or the browser's PDF viewer), its details and actions. */
export function DocumentPreviewDialog({ document, onClose }: { document: UserDocument; onClose: () => void }) {
    const { t, i18n } = useTranslation();
    const preview = useDocumentPreview(document.id, document.sha256);
    const { update, remove } = useDocumentMutations();
    const [editing, setEditing] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const status = statusInfo(document.status, document.daysUntilExpiry, t);
    const meta = DOCUMENT_CATEGORY_META[document.category];
    const toneClass = status.tone === 'red' ? 'text-red-700' : status.tone === 'amber' ? 'text-amber-700' : '';

    const save = (payload: UpdateDocumentPayload) =>
        update.mutate(
            { id: document.id, payload },
            {
                onSuccess: () => {
                    toast.success(t('documents.edit.saved'));
                    setEditing(false);
                },
                onError: (error) => toast.error(t('documents.errors.update_failed'), { description: documentErrorMessage(error, t) }),
            },
        );

    const destroy = () =>
        remove.mutate(document, {
            onSuccess: () => {
                toast.success(t('documents.delete.done'));
                onClose();
            },
            onError: (error) => toast.error(t('documents.errors.delete_failed'), { description: documentErrorMessage(error, t) }),
        });

    return (
        <Dialog title={document.displayName} onClose={onClose} size="lg" closeLabel={t('documents.detail.close')}>
            <div className="grid gap-6 md:grid-cols-[1fr_320px]">
                <div className="flex min-h-[360px] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                    {preview.status === 'loading' && <Loader2 className="h-6 w-6 animate-spin text-primary-light" aria-label="Chargement" />}
                    {preview.status === 'error' && (
                        <div className="space-y-3 p-6 text-center text-sm text-gray-600">
                            <p>{t('documents.errors.preview_failed')}</p>
                            <Button variant="outline" onClick={preview.retry}>
                                {t('documents.retry')}
                            </Button>
                        </div>
                    )}
                    {preview.status === 'ready' &&
                        (isPdf(document) ? (
                            <iframe src={preview.url} title={document.displayName} className="h-[70vh] w-full" />
                        ) : (
                            <img src={preview.url} alt={document.displayName} className="max-h-[70vh] w-full object-contain" />
                        ))}
                </div>

                <div className="space-y-4">
                    {editing ? (
                        <EditDocumentForm document={document} saving={update.isPending} onCancel={() => setEditing(false)} onSave={save} />
                    ) : (
                        <>
                            <dl className="divide-y divide-gray-100">
                                <Info label={t('documents.detail.category')} value={`${meta.emoji} ${t(`documents.categories.${document.category}`)}`} />
                                <Info
                                    label={t('documents.detail.validity')}
                                    value={document.expiresAt ? `${status.label} · ${formatDate(document.expiresAt, i18n.language, 'long')}` : status.label}
                                    className={toneClass}
                                />
                                <Info label={t('documents.detail.size')} value={formatFileSize(document.sizeBytes)} />
                                <Info label={t('documents.detail.added')} value={formatDate(document.createdAt, i18n.language, 'long')} />
                                {document.checklistTaskId && <Info label={t('documents.detail.checklist')} value={t('documents.detail.linked')} />}
                            </dl>
                            {(document.status === 'expired' || document.status === 'expiring_soon') && (
                                <p className={`rounded-lg p-3 text-sm ${status.tone === 'red' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-800'}`}>
                                    {t('documents.detail.renew')}
                                </p>
                            )}
                            <div className="flex flex-col gap-2">
                                <Button
                                    variant="outline"
                                    disabled={preview.status !== 'ready'}
                                    onClick={() => preview.blob && saveBlob(preview.blob, downloadName(document))}
                                >
                                    <Download className="h-4 w-4" aria-hidden /> {t('documents.detail.download')}
                                </Button>
                                <Button variant="outline" onClick={() => setEditing(true)}>
                                    <Pencil className="h-4 w-4" aria-hidden /> {t('documents.detail.edit')}
                                </Button>
                                <Button variant="danger" onClick={() => setConfirming(true)}>
                                    <Trash2 className="h-4 w-4" aria-hidden /> {t('documents.detail.delete')}
                                </Button>
                            </div>
                            <p className="text-xs text-gray-500">{t('documents.offline_note')}</p>
                        </>
                    )}
                </div>
            </div>

            {confirming && (
                <ConfirmDialog
                    title={t('documents.delete.title')}
                    description={t('documents.delete.description', { name: document.displayName })}
                    confirmLabel={t('documents.delete.confirm')}
                    pending={remove.isPending}
                    onConfirm={destroy}
                    onClose={() => setConfirming(false)}
                />
            )}
        </Dialog>
    );
}
