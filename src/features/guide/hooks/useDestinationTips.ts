import { useQuery } from '@tanstack/react-query';
import { getDestinationTips } from '@/core/api/destinations';
import { useApiLocale } from '@/core/hooks/useApiLocale';
import type { ApiLocale } from '@/core/i18n/apiLocale';

export const tipsQueryKey = (destinationId: string | undefined, locale: ApiLocale) =>
    ['tips', destinationId, locale] as const;

/** Saving and cultural tips of a destination; AI content changes rarely. */
export function useDestinationTips(destinationId: string | undefined) {
    const locale = useApiLocale();
    return useQuery({
        queryKey: tipsQueryKey(destinationId, locale),
        queryFn: async () => (await getDestinationTips(destinationId!, locale)).data.data,
        enabled: !!destinationId,
        staleTime: 1000 * 60 * 60,
    });
}
