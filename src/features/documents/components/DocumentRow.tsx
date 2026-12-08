import { useTranslation } from 'react-i18next';
import { CircleCheck, FileText, Image as ImageIcon, OctagonAlert, TriangleAlert } from 'lucide-react';
import type { UserDocument } from '@/core/api/documents';
import { formatDate, formatFileSize, isPdf, statusInfo } from '../utils';

const STATUS_STYLE = {
    green: { icon: CircleCheck, className: 'bg-green-50 text-green-700' },
    amber: { icon: TriangleAlert, className: 'bg-amber-50 text-amber-700' },
    red: { icon: OctagonAlert, className: 'bg-red-50 text-red-700' },
} as const;

export function DocumentRow({ document, onOpen }: { document: UserDocument; onOpen: (document: UserDocument) => void }) {
    const { t, i18n } = useTranslation();
    const status = statusInfo(document.status, document.daysUntilExpiry, t);
    const style = STATUS_STYLE[status.tone];
    const StatusIcon = style.icon;
    const pdf = isPdf(document);
    const TypeIcon = pdf ? FileText : ImageIcon;

    return (
        <li>
            <button
                type="button"
                onClick={() => onOpen(document)}
                className="flex w-full items-center gap-3 rounded-xl bg-white p-3 text-left shadow-sm ring-1 ring-slate-100 transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light"
            >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${pdf ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-600'}`}>
                    <TypeIcon className="h-5 w-5" aria-hidden />
                    <span className="sr-only">{pdf ? 'PDF' : 'Image'}</span>
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-primary-dark">{document.displayName}</span>
                    <span className="block truncate text-xs text-gray-500">
                        {formatFileSize(document.sizeBytes)} · {formatDate(document.createdAt, i18n.language)}
                        {status.hint && <span className={status.tone === 'red' ? 'text-red-700' : 'text-amber-700'}> · {status.hint}</span>}
                    </span>
                </span>
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}>
                    <StatusIcon className="h-3.5 w-3.5" aria-hidden />
                    <span className="hidden sm:inline">{status.label}</span>
                    <span className="sr-only sm:hidden">{status.label}</span>
                </span>
            </button>
        </li>
    );
}
