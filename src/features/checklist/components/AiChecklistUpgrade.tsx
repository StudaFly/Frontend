import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ui';
import { upgradeToAiChecklist } from '@/core/api/checklist';
import { getApiErrorMessage } from '@/core/api/errors';
import { useAiAccess } from '@/core/hooks/useAiAccess';
import type { Task } from '../types/task';
import { canUpgradeToAi } from '../utils/aiUpgrade';

interface AiChecklistUpgradeProps {
    mobilityId: string;
    tasks: Task[];
    onUpgraded: () => void;
}

/** Premium only: replaces the open generic tasks by the AI checklist of the destination. */
export function AiChecklistUpgrade({ mobilityId, tasks, onUpgraded }: AiChecklistUpgradeProps) {
    const aiAccess = useAiAccess();
    const queryClient = useQueryClient();
    const [confirming, setConfirming] = useState(false);
    const upgrade = useMutation({
        mutationFn: () => upgradeToAiChecklist(mobilityId),
        onSuccess: ({ data }) => {
            setConfirming(false);
            const result = data.data;
            if (result.status === 'unavailable') {
                toast.info("La checklist IA n'est pas encore prête pour ta destination. Réessaie plus tard.");
                return;
            }
            if (result.status === 'upgraded') {
                toast.success(`Checklist IA en place : ${result.added} tâches adaptées à ta destination.`);
            }
            onUpgraded();
            void queryClient.invalidateQueries({ queryKey: ['progress', mobilityId] });
        },
        onError: (err) => {
            setConfirming(false);
            toast.error(getApiErrorMessage(err, 'Impossible de passer à la checklist IA.'));
        },
    });

    if (!aiAccess || !canUpgradeToAi(tasks)) return null;

    return (
        <>
            <button
                type="button"
                onClick={() => setConfirming(true)}
                className="inline-flex min-h-11 items-center gap-2 self-end rounded-full border border-secondary/40 px-4 text-sm font-semibold text-primary-dark hover:bg-secondary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
                <Sparkles className="h-4 w-4 text-secondary" aria-hidden />
                Passer à la checklist IA
            </button>
            {confirming && (
                <ConfirmDialog
                    title="Passer à la checklist IA"
                    description="Les tâches génériques pas encore faites seront remplacées par une checklist adaptée à ta destination. Tes tâches cochées et tes tâches perso sont conservées."
                    confirmLabel="Remplacer"
                    pending={upgrade.isPending}
                    onConfirm={() => upgrade.mutate()}
                    onClose={() => setConfirming(false)}
                />
            )}
        </>
    );
}
