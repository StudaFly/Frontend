import { useSessionStore } from '@/core/auth/sessionStore';
import { DEFAULT_API_LOCALE, type ApiLocale } from '@/core/i18n/apiLocale';

/** Content language chosen in the profile (`users.locale`), French when none is set. */
export function useApiLocale(): ApiLocale {
    return useSessionStore((state) => state.user?.locale) ?? DEFAULT_API_LOCALE;
}
