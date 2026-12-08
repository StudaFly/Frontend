import { useTranslation } from 'react-i18next';
import type { DocumentCategory } from '@/core/api/documents';
import { DOCUMENT_CATEGORIES, DOCUMENT_CATEGORY_META } from '../constants';

export function CategoryPicker({ value, onChange }: { value: DocumentCategory; onChange: (category: DocumentCategory) => void }) {
    const { t } = useTranslation();
    return (
        <fieldset>
            <legend className="mb-1 block text-sm font-semibold text-gray-700">{t('documents.upload.category')}</legend>
            <div className="flex flex-wrap gap-2">
                {DOCUMENT_CATEGORIES.map((category) => {
                    const selected = category === value;
                    return (
                        <label
                            key={category}
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-secondary ${
                                selected
                                    ? `${DOCUMENT_CATEGORY_META[category].chip} border-transparent text-white`
                                    : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                            }`}
                        >
                            <input
                                type="radio"
                                name="document-category"
                                value={category}
                                checked={selected}
                                onChange={() => onChange(category)}
                                className="sr-only"
                            />
                            <span aria-hidden>{DOCUMENT_CATEGORY_META[category].emoji} </span>
                            {t(`documents.categories.${category}`)}
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}
