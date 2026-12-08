import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui';

function inOneYear(): string {
    const date = new Date();
    date.setFullYear(date.getFullYear() + 1);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Checkbox "has an expiry date" + native date input. */
export function ExpiryField({ value, onChange, suggested = false }: { value: string | null; onChange: (value: string | null) => void; suggested?: boolean }) {
    const { t } = useTranslation();
    return (
        <div className="space-y-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2 font-semibold text-gray-700">
                <input
                    type="checkbox"
                    checked={value !== null}
                    onChange={(e) => onChange(e.target.checked ? inOneYear() : null)}
                    className="h-4 w-4 rounded border-gray-300 text-primary-light"
                />
                {t('documents.upload.has_expiry')}
            </label>
            {value !== null ? (
                <label className="block">
                    <span className="mb-1 block text-gray-600">{t('documents.upload.expiry')}</span>
                    <Input type="date" value={value} onChange={(e) => onChange(e.target.value || null)} required />
                    <span className="mt-1 block text-xs text-gray-500">{t('documents.upload.expiry_hint')}</span>
                </label>
            ) : (
                suggested && <p className="text-xs text-amber-700">{t('documents.upload.suggest_expiry')}</p>
            )}
        </div>
    );
}
