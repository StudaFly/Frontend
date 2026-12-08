/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSessionStore } from '@/core/auth/sessionStore';
import { AiChecklistUpgrade } from '@/features/checklist/components/AiChecklistUpgrade';
import { canUpgradeToAi } from '@/features/checklist/utils/aiUpgrade';
import type { Task, TaskSource } from '@/features/checklist/types/task';
import { renderWithProviders } from '../utils/providers';

vi.mock('@/core/api/checklist', () => ({ upgradeToAiChecklist: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), info: vi.fn(), error: vi.fn() } }));

import { upgradeToAiChecklist } from '@/core/api/checklist';
import { toast } from 'sonner';

const task = (id: string, source: TaskSource | null, isCompleted = false): Task => ({
    id,
    mobilityId: 'm1',
    title: `Task ${id}`,
    description: null,
    category: 'admin',
    deadline: null,
    daysUntilDeadline: null,
    isCompleted,
    priority: 2,
    source,
    links: [],
});

const TEMPLATE_TASKS = [task('1', 'template'), task('2', 'template', true), task('3', 'custom')];

function setPremium(active: boolean) {
    act(() =>
        useSessionStore.setState({
            user: { premium: { active, source: active ? 'purchase' : null, until: null } } as any,
        }),
    );
}

function renderUpgrade(onUpgraded = vi.fn()) {
    renderWithProviders(<AiChecklistUpgrade mobilityId="m1" tasks={TEMPLATE_TASKS} onUpgraded={onUpgraded} />);
    return onUpgraded;
}

beforeEach(() => {
    vi.clearAllMocks();
    setPremium(true);
});

describe('canUpgradeToAi', () => {
    it('needs an open template task and no AI task', () => {
        expect(canUpgradeToAi(TEMPLATE_TASKS)).toBe(true);
        expect(canUpgradeToAi([task('1', 'template', true), task('2', null)])).toBe(false);
        expect(canUpgradeToAi([task('1', 'template'), task('2', 'ai')])).toBe(false);
    });
});

describe('AiChecklistUpgrade', () => {
    it('is hidden without Premium', () => {
        setPremium(false);
        renderUpgrade();

        expect(screen.queryByRole('button', { name: /checklist IA/ })).not.toBeInTheDocument();
    });

    it('asks for confirmation, then replaces the tasks', async () => {
        vi.mocked(upgradeToAiChecklist).mockResolvedValue({
            data: { data: { status: 'upgraded', removed: 1, added: 20 } },
        } as any);
        const onUpgraded = renderUpgrade();

        await userEvent.click(screen.getByRole('button', { name: 'Passer à la checklist IA' }));
        expect(screen.getByText(/Tes tâches cochées et tes tâches perso sont conservées/)).toBeInTheDocument();
        expect(upgradeToAiChecklist).not.toHaveBeenCalled();
        await userEvent.click(screen.getByRole('button', { name: 'Remplacer' }));

        await vi.waitFor(() => expect(onUpgraded).toHaveBeenCalled());
        expect(upgradeToAiChecklist).toHaveBeenCalledWith('m1');
        expect(toast.success).toHaveBeenCalledWith('Checklist IA en place : 20 tâches adaptées à ta destination.');
    });

    it('keeps the tasks when the AI checklist is not ready', async () => {
        vi.mocked(upgradeToAiChecklist).mockResolvedValue({
            data: { data: { status: 'unavailable', removed: 0, added: 0 } },
        } as any);
        const onUpgraded = renderUpgrade();

        await userEvent.click(screen.getByRole('button', { name: 'Passer à la checklist IA' }));
        await userEvent.click(screen.getByRole('button', { name: 'Remplacer' }));

        await vi.waitFor(() => expect(toast.info).toHaveBeenCalled());
        expect(onUpgraded).not.toHaveBeenCalled();
    });

    it('shows the API error', async () => {
        vi.mocked(upgradeToAiChecklist).mockRejectedValue(new Error('boom'));
        renderUpgrade();

        await userEvent.click(screen.getByRole('button', { name: 'Passer à la checklist IA' }));
        await userEvent.click(screen.getByRole('button', { name: 'Remplacer' }));

        await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith('Impossible de passer à la checklist IA.'));
    });
});
