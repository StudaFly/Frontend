import { useQuery } from '@tanstack/react-query';
import { getDestinationGuide } from '@/core/api/destinations';
import { useAiAccess } from '@/core/hooks/useAiAccess';
import { useApiLocale } from '@/core/hooks/useApiLocale';
import type { ApiLocale } from '@/core/i18n/apiLocale';

export const guideQueryKey = (destinationId: string | undefined, locale: ApiLocale, aiAccess: boolean) =>
    ['guide', destinationId, locale, aiAccess] as const;

/** Destination guide in the UI language (French when that language is not available). */
export function useDestinationGuide(destinationId: string | undefined, options: { enabled?: boolean; retry?: boolean } = {}) {
    const locale = useApiLocale();
    const aiAccess = useAiAccess();
    return useQuery({
        queryKey: guideQueryKey(destinationId, locale, aiAccess),
        queryFn: async () => (await getDestinationGuide(destinationId!, locale)).data.data,
        enabled: !!destinationId && (options.enabled ?? true),
        ...(options.retry !== undefined && { retry: options.retry }),
        staleTime: 1000 * 60 * 60,
    });
}
