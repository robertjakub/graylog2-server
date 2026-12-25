/*
 * Copyright (C) 2020 Graylog, Inc.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the Server Side Public License, version 1,
 * as published by MongoDB, Inc.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * Server Side Public License for more details.
 *
 * You should have received a copy of the Server Side Public License
 * along with this program. If not, see
 * <http://www.mongodb.com/licensing/server-side-public-license>.
 */

/**
 * The UI languages shipped with the web interface, as BCP-47 tags.
 *
 * Add a new language by extending this list, adding a message catalog in `messages/`
 * and a display name in `LOCALE_DISPLAY_NAMES`.
 *
 * `en-GB` is a *derived* catalog (see `dev/i18n/deriveCatalog.js`): terminology
 * identical to `en-US`, British spelling only. `en-US` must stay first — the
 * catalog gates use it as the parity reference.
 */
export const SUPPORTED_LOCALES = ['en-US', 'en-GB', 'de-DE', 'pl-PL', 'fr-FR'] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

/**
 * The locale used when no other locale can be determined (no stored preference,
 * no matching browser language). Messages fall back to this locale as well.
 */
export const DEFAULT_LOCALE: SupportedLocale = 'en-US';

/**
 * Key under which the chosen language is persisted (localStorage, same key is used
 * for the `locale` user preference on the server).
 */
export const LOCALE_PREFERENCE_KEY = 'locale';

/**
 * Display names of the supported languages, always written in their own language,
 * which is the common convention for language pickers.
 */
export const LOCALE_DISPLAY_NAMES: Record<SupportedLocale, string> = {
  'en-US': 'English',
  'en-GB': 'English (UK)',
  'de-DE': 'Deutsch',
  'pl-PL': 'Polski',
  'fr-FR': 'Français',
};

/**
 * Normalizes an arbitrary locale string (e.g. `en_US`, `DE-de`, `pl`) to one of the
 * supported locales. Matches exact locales first, then falls back to the language
 * subtag (`de-AT` -> `de-DE`). Returns `undefined` for unsupported languages.
 *
 * Note for `en-*`: plain `en` and other regional variants (`en-AU`, `en-CA`, …)
 * fall back to `en-US` (the first `en` locale in the list); only `en-GB` is
 * matched exactly.
 */
export const normalizeLocale = (value: unknown): SupportedLocale | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim().replace(/_/g, '-').toLowerCase();

  if (!normalized) {
    return undefined;
  }

  const exactMatch = SUPPORTED_LOCALES.find((locale) => locale.toLowerCase() === normalized);

  if (exactMatch) {
    return exactMatch;
  }

  const language = normalized.split('-')[0];

  return SUPPORTED_LOCALES.find((locale) => locale.split('-')[0] === language);
};

/**
 * Tries to determine the user's language from the browser settings
 * (`navigator.languages`, falling back to `navigator.language`).
 */
export const detectBrowserLocale = (): SupportedLocale | undefined => {
  if (typeof navigator === 'undefined') {
    return undefined;
  }

  const candidates = [...(navigator.languages ?? []), navigator.language].filter(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.length > 0,
  );

  for (const candidate of candidates) {
    const locale = normalizeLocale(candidate);

    if (locale) {
      return locale;
    }
  }

  return undefined;
};

/**
 * Resolves the locale to use, in order of precedence:
 * 1. the explicitly given preference (stored user choice),
 * 2. the browser language, if it matches a supported locale,
 * 3. `DEFAULT_LOCALE`.
 */
export const resolveLocale = (preference?: unknown): SupportedLocale =>
  normalizeLocale(preference) ?? detectBrowserLocale() ?? DEFAULT_LOCALE;
