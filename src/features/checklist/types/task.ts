import type { DocumentCategory } from '@/core/api/documents';

export type TaskCategory = 'admin' | 'finance' | 'housing' | 'health' | 'practical';
export type TaskPriority = 1 | 2 | 3; // 1=haute, 2=moyenne, 3=basse
/** Origin of a task; null for tasks created before the backend recorded it. */
export type TaskSource = 'template' | 'ai' | 'custom';

/** Official page cited by an AI task, label in the task language. */
export interface TaskLink {
    label: string;
    url: string;
}

/** Task as returned by the backend (TaskRead). */
export interface Task {
    id: string;
    mobilityId: string;
    title: string;
    description: string | null;
    category: TaskCategory;
    deadline: string | null;
    /** Computed by the backend: days to the deadline, negative when overdue. */
    daysUntilDeadline: number | null;
    isCompleted: boolean;
    priority: TaskPriority;
    source: TaskSource | null;
    /** Official sources of an AI task, empty for the others. */
    links: TaskLink[];
    /** Set on a "scan your …" task: adding a document of this category completes it. */
    documentCategory?: DocumentCategory | null;
}

/** A checklist tab: "all" or one of the categories served by GET /reference. */
export interface CategoryMeta {
    id: TaskCategory | 'all';
    label: string;
}

export interface NewTaskFormData {
    title: string;
    description: string;
    category: TaskCategory;
    deadline: string;
    priority: TaskPriority;
}
