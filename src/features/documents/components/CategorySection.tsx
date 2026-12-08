import { useTranslation } from 'react-i18next';
import type { UserDocument } from '@/core/api/documents';
import { DOCUMENT_CATEGORY_META } from '../constants';
import type { DocumentSection } from '../utils';
import { DocumentRow } from './DocumentRow';

export function CategorySection({ section, onOpen }: { section: DocumentSection; onOpen: (document: UserDocument) => void }) {
    const { t } = useTranslation();
    const meta = DOCUMENT_CATEGORY_META[section.category];
    const headingId = `documents-${section.category}`;

    return (
        <section aria-labelledby={headingId}>
            <div className="mb-2 flex items-center gap-2">
                <span aria-hidden>{meta.emoji}</span>
                <h2 id={headingId} className="flex-1 font-heading text-sm font-bold text-primary-dark">
                    {t(`documents.categories.${section.category}`)}
                </h2>
                <span className={`rounded-full px-2 text-xs font-bold ${meta.badge}`}>{section.documents.length}</span>
            </div>
            {section.documents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-300 p-4 text-center text-xs text-gray-500">
                    {t('documents.empty_section')}
                </p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {section.documents.map((document) => (
                        <DocumentRow key={document.id} document={document} onOpen={onOpen} />
                    ))}
                </ul>
            )}
        </section>
    );
}
