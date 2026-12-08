/** Content languages served by the backend (`?locale=`). */
export type ApiLocale = 'en-GB' | 'fr' | 'es';

export const API_LOCALES: readonly ApiLocale[] = ['fr', 'en-GB', 'es'];

export const DEFAULT_API_LOCALE: ApiLocale = 'fr';
