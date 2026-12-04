import { useTranslation } from 'react-i18next';
import { toApiLocale, type ApiLocale } from '@/core/i18n/apiLocale';

/** Backend locale of the current UI language; re-renders when the language changes. */
export function useApiLocale(): ApiLocale {
    const { i18n } = useTranslation();
    return toApiLocale(i18n.language);
}
