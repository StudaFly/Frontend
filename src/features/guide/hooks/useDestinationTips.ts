import { useQuery } from '@tanstack/react-query';
import { getDestinationTips } from '@/core/api/destinations';
import { useAiAccess } from '@/core/hooks/useAiAccess';
import { useApiLocale } from '@/core/hooks/useApiLocale';
import type { ApiLocale } from '@/core/i18n/apiLocale';

export const tipsQueryKey = (destinationId: string | undefined, locale: ApiLocale, aiAccess: boolean) =>
    ['tips', destinationId, locale, aiAccess] as const;

/** Saving and cultural tips of a destination; AI content changes rarely. */
export function useDestinationTips(destinationId: string | undefined) {
    const locale = useApiLocale();
    const aiAccess = useAiAccess();
    return useQuery({
        queryKey: tipsQueryKey(destinationId, locale, aiAccess),
        queryFn: async () => (await getDestinationTips(destinationId!, locale)).data.data,
        enabled: !!destinationId,
        staleTime: 1000 * 60 * 60,
    });
}
