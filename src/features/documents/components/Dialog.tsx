import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** Wide: the preview (document next to its details). */
    size?: 'md' | 'lg';
    closeLabel: string;
}

/** Accessible modal: focus moved inside, Escape and the backdrop close it. */
export function Dialog({ title, onClose, children, size = 'md', closeLabel }: DialogProps) {
    const panel = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        panel.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            previous?.focus?.();
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div
                ref={panel}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                tabIndex={-1}
                className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white p-6 shadow-xl focus:outline-none ${size === 'lg' ? 'max-w-5xl' : 'max-w-lg'}`}
            >
                <div className="mb-4 flex items-start justify-between gap-4">
                    <h2 className="font-heading text-lg font-bold text-primary-dark break-all">{title}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={closeLabel}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" aria-hidden />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}
