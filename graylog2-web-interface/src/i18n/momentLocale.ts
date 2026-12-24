/*
 * Copyright (C) 2020 Graylog, Inc.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the Server Side Public License, version 1,
 * as published by MongoDB, Inc.
 *
 * You should have received a copy of the Server Side Public License
 * along with this program. If not, see
 * <http://www.mongodb.com/licensing/server-side-public-license>.
 */
import moment from 'moment';

// Side-effect imports: moment does not bundle locales automatically.
import 'moment/locale/de';
import 'moment/locale/pl';
import 'moment/locale/fr';

/**
 * Syncs moment's global locale with the active app locale so relative times
 * ("1 dzień temu") and formatted dates ("22 gru 2026") follow the UI language.
 * Called from `AppIntlProvider`'s render body: the provider renders before any
 * child formats a date, and a locale change re-renders the provider, so there
 * is no window in which stale-locale strings could be committed to the DOM.
 */
export const setMomentLocale = (locale: string): void => {
  const language = String(locale || 'en').split('-')[0];

  moment.locale(language === 'pl' || language === 'de' || language === 'fr' ? language : 'en');
};
