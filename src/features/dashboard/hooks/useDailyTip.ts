import { useQuery } from '@tanstack/react-query';
import { getDailyTip } from '@/core/api/mobilities';
import { useApiLocale } from '@/core/hooks/useApiLocale';
import type { ApiLocale } from '@/core/i18n/apiLocale';

export const dailyTipQueryKey = (mobilityId: string | undefined, locale: ApiLocale) =>
    ['daily-tip', mobilityId, locale] as const;

/** Tip of the day of a mobility (the backend keeps it for the whole day). */
export function useDailyTip(mobilityId: string | undefined) {
    const locale = useApiLocale();
    return useQuery({
        queryKey: dailyTipQueryKey(mobilityId, locale),
        queryFn: async () => (await getDailyTip(mobilityId!, locale)).data.data,
        enabled: !!mobilityId,
        staleTime: 1000 * 60 * 60,
    });
}
