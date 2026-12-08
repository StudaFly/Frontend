import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AiBadge } from '@/components/shared/AiBadge';
import { CATEGORY_ICON_MAP } from '../constants';
import { TaskCheckbox } from './TaskCheckbox';
import { TaskPriorityBadge } from './TaskPriorityBadge';
import { TaskDeadlineBadge } from './TaskDeadlineBadge';
import { TaskDescription } from './TaskDescription';
import { TaskDocuments } from '@/features/documents';
import type { Task } from '../types/task';

interface TaskItemProps {
    task: Task;
    onToggle: (id: string) => void;
}

export function TaskItem({ task, onToggle }: TaskItemProps) {
    const [isOpen, setIsOpen] = useState(false);

    const Icon = CATEGORY_ICON_MAP[task.category];

    const title = task.title;
    const description = task.description ?? '';
    const links = task.links;
    const hasDescription = description.length > 0 || links.length > 0;
    // A "scan your …" task opens on its documents even without a description.
    const expandable = hasDescription || !!task.documentCategory;

    const borderClass = task.isCompleted
        ? 'border-l-4 border-l-secondary'
        : 'border-l-4 border-l-primary-dark';

    return (
        <div
            className={`rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition-opacity ${borderClass} ${task.isCompleted ? 'opacity-70' : ''}`}
        >
            {/* Main row */}
            <div
                role={expandable ? 'button' : undefined}
                tabIndex={expandable ? 0 : undefined}
                onClick={() => expandable && setIsOpen((o) => !o)}
                onKeyDown={(e) => {
                    if (expandable && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        setIsOpen((o) => !o);
                    }
                }}
                className={`flex items-center gap-4 px-5 py-4 ${expandable ? 'cursor-pointer select-none' : ''}`}
            >
                <TaskCheckbox
                    isCompleted={task.isCompleted}
                    onToggle={() => onToggle(task.id)}
                />

                <Icon size={20} className="flex-shrink-0 text-primary-dark" />

                <span
                    className={`flex-1 font-medium transition-colors ${
                        task.isCompleted ? 'text-gray-500 line-through' : 'text-gray-800'
                    }`}
                >
                    {title}
                </span>

                {task.source === 'ai' && <AiBadge />}

                {task.deadline && !task.isCompleted && (
                    <TaskDeadlineBadge deadline={task.deadline} />
                )}

                <TaskPriorityBadge priority={task.priority} />

                {expandable && (
                    <ChevronDown
                        size={16}
                        className={`flex-shrink-0 text-gray-500 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                )}
            </div>

            {/* Expandable description */}
            {hasDescription && isOpen && <TaskDescription description={description} links={links} />}
            {expandable && isOpen && <TaskDocuments mobilityId={task.mobilityId} task={task} />}
        </div>
    );
}
