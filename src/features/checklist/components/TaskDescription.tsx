import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { TaskLink } from '../types/task';

interface TaskDescriptionProps {
    description: string;
    links: TaskLink[];
}

export function TaskDescription({ description, links }: TaskDescriptionProps) {
    const { t } = useTranslation();
    return (
        <div className="space-y-3 border-t border-slate-100 px-5 pb-4 pt-3">
            {description && <p className="text-sm text-gray-500">{description}</p>}
            {links.length > 0 && (
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {t('checklist.task.sources_title')}
                    </p>
                    <ul className="mt-1 space-y-1">
                        {links.map((link) => (
                            <li key={link.url}>
                                <a
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(event) => event.stopPropagation()}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-primary underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                                >
                                    {link.label}
                                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                                    <span className="sr-only"> {t('checklist.task.new_tab')}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
