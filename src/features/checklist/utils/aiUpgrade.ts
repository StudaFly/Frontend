import type { Task } from '../types/task';

/** True when open generic tasks remain and the checklist has no AI task yet. */
export function canUpgradeToAi(tasks: Task[]): boolean {
    return (
        tasks.some((task) => task.source === 'template' && !task.isCompleted) &&
        !tasks.some((task) => task.source === 'ai')
    );
}
