import { useQuery } from '@tanstack/react-query';
import { getDeparturePlan } from '@/core/api/mobilities';
import { useAiAccess } from '@/core/hooks/useAiAccess';
import { useApiLocale } from '@/core/hooks/useApiLocale';
import type { ApiLocale } from '@/core/i18n/apiLocale';

export const departurePlanQueryKey = (mobilityId: string | undefined, locale: ApiLocale) =>
    ['departure-plan', mobilityId, locale] as const;

/** Jour J plan of a mobility, in the interface language, with the ticks of every device. Premium only. */
export function useDeparturePlan(mobilityId: string | undefined) {
    const locale = useApiLocale();
    const premium = useAiAccess();
    return useQuery({
        queryKey: departurePlanQueryKey(mobilityId, locale),
        queryFn: async () => (await getDeparturePlan(mobilityId!, locale)).data.data,
        enabled: !!mobilityId && premium,
        staleTime: 1000 * 60 * 60,
        refetchOnWindowFocus: 'always',
    });
}
