import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FileText, ListChecks, Lock } from 'lucide-react';
import { Button, Field, Input } from '@/components/ui';
import type { DocumentCategory, UserDocument } from '@/core/api/documents';
import { DOCUMENT_CATEGORY_META, NAME_MAX_LENGTH } from '../constants';
import { useDocumentMutations } from '../hooks/useDocuments';
import { documentErrorMessage, formatFileSize, stripExtension, validateFile } from '../utils';
import { CategoryPicker } from './CategoryPicker';
import { Dialog } from './Dialog';
import { ExpiryField } from './ExpiryField';
import { FilePicker } from './FilePicker';

export interface UploadContext {
    category?: DocumentCategory;
    taskId?: string;
    taskTitle?: string;
}

interface UploadDialogProps {
    mobilityId: string;
    initialFile: File | null;
    context: UploadContext;
    maxBytes: number;
    onClose: () => void;
    onUploaded: (document: UserDocument) => void;
}

export function UploadDialog({ mobilityId, initialFile, context, maxBytes, onClose, onUploaded }: UploadDialogProps) {
    const { t } = useTranslation();
    const { upload, progress } = useDocumentMutations();
    const [file, setFile] = useState<File | null>(initialFile);
    const [name, setName] = useState(initialFile ? stripExtension(initialFile.name).slice(0, NAME_MAX_LENGTH) : '');
    const [category, setCategory] = useState<DocumentCategory>(context.category ?? 'other');
    const [expiresAt, setExpiresAt] = useState<string | null>(null);
    const [completeTask, setCompleteTask] = useState(true);

    const fileError = file ? validateFile(file, maxBytes, t) : null;
    const previewUrl = useMemo(() => (file && file.type.startsWith('image/') && !fileError ? URL.createObjectURL(file) : null), [file, fileError]);
    useEffect(() => () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
    }, [previewUrl]);

    const choose = (picked: File) => {
        setFile(picked);
        setName(stripExtension(picked.name).slice(0, NAME_MAX_LENGTH));
    };

    const trimmed = name.trim();
    const canSubmit = !!file && !fileError && trimmed.length > 0 && !upload.isPending;

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!canSubmit || !file) return;
        upload.mutate(
            {
                mobilityId,
                file,
                displayName: trimmed,
                category,
                expiresAt,
                checklistTaskId: context.taskId ?? null,
                completeTask: !!context.taskId && completeTask,
            },
            {
                onSuccess: (document) => {
                    toast.success(t('documents.upload.success'));
                    onUploaded(document);
                },
                onError: (error) =>
                    toast.error(t('documents.errors.upload_failed'), { description: documentErrorMessage(error, t) }),
            },
        );
    };

    const close = upload.isPending ? () => undefined : onClose;

    return (
        <Dialog title={t('documents.upload.title')} onClose={close} closeLabel={t('documents.detail.close')}>
            {!file ? (
                <FilePicker onFile={choose} maxBytes={maxBytes} />
            ) : (
                <form onSubmit={submit} className="space-y-4">
                    <div className="flex items-center gap-3 rounded-xl bg-gray-50 p-3">
                        {previewUrl ? (
                            <img src={previewUrl} alt="" className="h-16 w-16 rounded-lg object-cover" />
                        ) : (
                            <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-red-50 text-red-700">
                                <FileText className="h-7 w-7" aria-hidden />
                            </span>
                        )}
                        <div className="min-w-0 flex-1 text-sm">
                            <p className="truncate font-semibold text-gray-800">{file.name}</p>
                            <p className={fileError ? 'text-red-700' : 'text-gray-500'} role={fileError ? 'alert' : undefined}>
                                {fileError ?? formatFileSize(file.size)}
                            </p>
                        </div>
                        <Button type="button" variant="ghost" onClick={() => setFile(null)} disabled={upload.isPending}>
                            {t('documents.upload.change_file')}
                        </Button>
                    </div>

                    <Field label={t('documents.upload.name')}>
                        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX_LENGTH} required />
                    </Field>

                    <CategoryPicker value={category} onChange={setCategory} />

                    <ExpiryField value={expiresAt} onChange={setExpiresAt} suggested={DOCUMENT_CATEGORY_META[category].suggestsExpiry} />

                    {context.taskId && (
                        <div className="space-y-2 rounded-xl bg-blue-50 p-3 text-sm text-primary-dark">
                            <p className="flex items-center gap-2">
                                <ListChecks className="h-4 w-4" aria-hidden />
                                {t('documents.upload.linked_task', { title: context.taskTitle ?? 'Checklist' })}
                            </p>
                            <label className="flex cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={completeTask}
                                    onChange={(e) => setCompleteTask(e.target.checked)}
                                    className="h-4 w-4 rounded border-gray-300"
                                />
                                {t('documents.upload.complete_task')}
                            </label>
                        </div>
                    )}

                    <p className="flex items-center gap-2 text-xs text-gray-500">
                        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        {t('documents.upload.privacy')}
                    </p>

                    {upload.isPending && (
                        <div aria-live="polite">
                            <div
                                className="h-2 overflow-hidden rounded-full bg-gray-100"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(progress * 100)}
                                aria-label={t('documents.upload.progress', { percent: Math.round(progress * 100) })}
                            >
                                <div className="h-full bg-secondary transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
                            </div>
                            <p className="mt-1 text-center text-xs text-gray-500">
                                {t('documents.upload.progress', { percent: Math.round(progress * 100) })}
                            </p>
                        </div>
                    )}

                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose} disabled={upload.isPending}>
                            {t('documents.upload.cancel')}
                        </Button>
                        <Button type="submit" disabled={!canSubmit}>
                            {t('documents.upload.submit')}
                        </Button>
                    </div>
                </form>
            )}
        </Dialog>
    );
}
