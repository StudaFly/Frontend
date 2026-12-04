/** Content languages served by the backend (`?locale=`). */
export type ApiLocale = 'en-GB' | 'fr' | 'es';

/** Maps an i18next language (`fr`, `en`, `en-US`, `es-ES`…) to a backend locale, `fr` by default. */
export function toApiLocale(lng?: string | null): ApiLocale {
    const language = (lng ?? '').toLowerCase();
    if (language.startsWith('en')) return 'en-GB';
    if (language.startsWith('es')) return 'es';
    return 'fr';
}
