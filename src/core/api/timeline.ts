import apiClient from './client';
import type { ApiLocale } from '@/core/i18n/apiLocale';
import type { ApiResponse } from './types';
import type { TaskSource } from '@/features/checklist/types/task';

export interface TimelineTask {
    id: string;
    mobilityId: string;
    title: string;
    description: string | null;
    category: 'admin' | 'finance' | 'housing' | 'health' | 'practical';
    deadline: string | null;
    /** Computed by the backend: days to the deadline, negative when overdue. */
    daysUntilDeadline: number | null;
    isCompleted: boolean;
    priority: 1 | 2 | 3;
    source: TaskSource | null;
}


export const getTimeline = (mobilityId: string, locale: ApiLocale) =>
    apiClient.get<ApiResponse<TimelineTask[]>>(`/mobilities/${mobilityId}/timeline`, { params: { locale } });
