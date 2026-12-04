import { useRef, useState, type DragEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload } from 'lucide-react';
import { ACCEPT_ATTRIBUTE } from '../constants';
import { formatFileSize } from '../utils';

/** Drop area + "choose a file" button (keyboard and screen readers use the button). */
export function FilePicker({ onFile, maxBytes }: { onFile: (file: File) => void; maxBytes: number }) {
    const { t } = useTranslation();
    const input = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);

    const drop = (event: DragEvent) => {
        event.preventDefault();
        setOver(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
    };

    return (
        <div
            onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={drop}
            className={`flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                over ? 'border-primary-light bg-blue-50' : 'border-gray-300 bg-gray-50'
            }`}
        >
            <Upload className="h-8 w-8 text-primary-light" aria-hidden />
            <p className="font-semibold text-primary-dark">{t('documents.drop_here')}</p>
            <p className="text-xs text-gray-500">{t('documents.drop_hint', { max: formatFileSize(maxBytes) })}</p>
            <button
                type="button"
                onClick={() => input.current?.click()}
                className="min-h-[44px] rounded-lg bg-primary-light px-4 py-2 text-sm font-semibold text-white hover:bg-primary"
            >
                {t('documents.choose_file')}
            </button>
            <input
                ref={input}
                type="file"
                accept={ACCEPT_ATTRIBUTE}
                className="sr-only"
                tabIndex={-1}
                aria-label={t('documents.choose_file')}
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onFile(file);
                    e.target.value = '';
                }}
            />
        </div>
    );
}
