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
export { default as AppIntlProvider } from './AppIntlProvider';
export { default as LanguageContext, type LanguageContextValue } from './LanguageContext';
export { default as useTranslation, type TranslationApi, type TranslateFunction } from './useTranslation';
export { translate, setCurrentIntl } from './translate';
export {
  DEFAULT_LOCALE,
  LOCALE_DISPLAY_NAMES,
  LOCALE_PREFERENCE_KEY,
  SUPPORTED_LOCALES,
  detectBrowserLocale,
  normalizeLocale,
  resolveLocale,
  type SupportedLocale,
} from './locales';
