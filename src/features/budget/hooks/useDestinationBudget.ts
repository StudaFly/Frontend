import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getDestinationBudget, type BudgetLifestyle } from '@/core/api/destinations';

export const budgetQueryKey = (destinationId: string | undefined, lifestyle: BudgetLifestyle) =>
    ['budget', destinationId, lifestyle] as const;

/** Monthly budget of a destination for a lifestyle; keeps the previous figures while switching. */
export function useDestinationBudget(
    destinationId: string | undefined,
    lifestyle: BudgetLifestyle = 'standard',
    options: { enabled?: boolean; retry?: boolean } = {},
) {
    return useQuery({
        queryKey: budgetQueryKey(destinationId, lifestyle),
        queryFn: async () => (await getDestinationBudget(destinationId!, lifestyle)).data.data,
        enabled: !!destinationId && (options.enabled ?? true),
        ...(options.retry !== undefined && { retry: options.retry }),
        placeholderData: keepPreviousData,
    });
}
