import { useMutation, useQueryClient } from '@tanstack/react-query';
import { setDepartureStepChecked, type DeparturePlan } from '@/core/api/mobilities';

interface Toggle {
    stepId: string;
    checked: boolean;
}

/** Ticks a Jour J step on the server, shown at once and rolled back if the call fails. */
export function useToggleDepartureStep(mobilityId: string | undefined) {
    const queryClient = useQueryClient();
    const planKey = ['departure-plan', mobilityId] as const;

    return useMutation({
        mutationFn: ({ stepId, checked }: Toggle) => setDepartureStepChecked(mobilityId!, stepId, checked),
        onMutate: async ({ stepId, checked }: Toggle) => {
            await queryClient.cancelQueries({ queryKey: planKey });
            const previous = queryClient.getQueriesData<DeparturePlan>({ queryKey: planKey });
            queryClient.setQueriesData<DeparturePlan>({ queryKey: planKey }, (plan) =>
                plan && {
                    ...plan,
                    steps: plan.steps.map((step) => (step.id === stepId ? { ...step, checked } : step)),
                },
            );
            return { previous };
        },
        onError: (_err, _toggle, context) => {
            context?.previous.forEach(([key, plan]) => queryClient.setQueryData(key, plan));
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: planKey }),
    });
}
