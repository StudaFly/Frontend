import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ChevronRight, Paperclip, Plus } from 'lucide-react';
import type { DocumentCategory } from '@/core/api/documents';
import { useDocuments } from '../hooks/useDocuments';

interface TaskDocumentsProps {
    mobilityId: string;
    task: { id: string; title: string; documentCategory?: DocumentCategory | null };
}

/** In an expanded checklist task: its documents, and "add the document" for a scan task (US-25). */
export function TaskDocuments({ mobilityId, task }: TaskDocumentsProps) {
    const { t } = useTranslation();
    const { documents } = useDocuments(mobilityId);
    const linked = documents.filter((d) => d.checklistTaskId === task.id);
    if (!task.documentCategory && linked.length === 0) return null;

    const uploadLink = `/documents?${new URLSearchParams({
        upload: '1',
        taskId: task.id,
        taskTitle: task.title,
        ...(task.documentCategory ? { category: task.documentCategory } : {}),
    }).toString()}`;

    return (
        <div className="flex flex-col gap-2 px-5 pb-4">
            {linked.map((document) => (
                <Link
                    key={document.id}
                    to={`/documents?open=${document.id}`}
                    aria-label={t('documents.task.open', { name: document.displayName })}
                    className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-primary-dark hover:bg-blue-100"
                >
                    <Paperclip className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{document.displayName}</span>
                    <ChevronRight className="h-4 w-4 text-gray-500" aria-hidden />
                </Link>
            ))}
            {task.documentCategory && (
                <Link
                    to={uploadLink}
                    className="inline-flex min-h-[40px] items-center gap-2 self-start rounded-full bg-primary-dark px-4 py-2 text-sm font-semibold text-white hover:bg-primary-light"
                >
                    <Plus className="h-4 w-4" aria-hidden />
                    {linked.length ? t('documents.task.add_another') : t('documents.task.add')}
                </Link>
            )}
        </div>
    );
}
