import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Field, Input } from '@/components/ui';
import type { DocumentCategory, UpdateDocumentPayload, UserDocument } from '@/core/api/documents';
import { NAME_MAX_LENGTH } from '../constants';
import { CategoryPicker } from './CategoryPicker';
import { ExpiryField } from './ExpiryField';

interface EditDocumentFormProps {
    document: UserDocument;
    saving: boolean;
    onCancel: () => void;
    onSave: (payload: UpdateDocumentPayload) => void;
}

/** Sends only what changed. */
export function EditDocumentForm({ document, saving, onCancel, onSave }: EditDocumentFormProps) {
    const { t } = useTranslation();
    const [name, setName] = useState(document.displayName);
    const [category, setCategory] = useState<DocumentCategory>(document.category);
    const [expiresAt, setExpiresAt] = useState<string | null>(document.expiresAt);
    const trimmed = name.trim();

    const submit = (event: FormEvent) => {
        event.preventDefault();
        const payload: UpdateDocumentPayload = {};
        if (trimmed !== document.displayName) payload.displayName = trimmed;
        if (category !== document.category) payload.category = category;
        if (expiresAt !== document.expiresAt) payload.expiresAt = expiresAt;
        if (Object.keys(payload).length === 0) onCancel();
        else onSave(payload);
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            <Field label={t('documents.upload.name')}>
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX_LENGTH} required />
            </Field>
            <CategoryPicker value={category} onChange={setCategory} />
            <ExpiryField value={expiresAt} onChange={setExpiresAt} />
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onCancel}>
                    {t('documents.upload.cancel')}
                </Button>
                <Button type="submit" disabled={!trimmed || saving}>
                    {t('documents.edit.save')}
                </Button>
            </div>
        </form>
    );
}
