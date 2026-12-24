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
import { useCallback, useMemo } from 'react';
import { createIntl, useIntl } from 'react-intl';
import type { IntlShape, PrimitiveType } from 'react-intl';

import { DEFAULT_LOCALE } from 'i18n/locales';

import { stringifyValues } from './translate';

// Used when a component is rendered outside of `AppIntlProvider`, e.g. in tests or by
// code mounted separately. Message ids are the English source strings, so everything
// falls back to English and the UI keeps working.
const fallbackIntl: IntlShape = createIntl({ locale: DEFAULT_LOCALE, messages: {}, onError: () => {} });

const useIntlOrDefault = (): { intl: IntlShape; isFallback: boolean } => {
  try {
    return { intl: useIntl(), isFallback: false };
  } catch {
    return { intl: fallbackIntl, isFallback: true };
  }
};

export type TranslateFunction = (id: string, values?: Record<string, unknown>) => string;

export type TranslationApi = {
  /**
   * Translates the message with the given id. The id is the English source string,
   * e.g. `t('Log out')` or `t('User Menu for {fullName}', { fullName })`.
   * Missing translations fall back to the id itself.
   */
  t: TranslateFunction;
  /** The underlying react-intl instance, for plurals, `FormattedNumber`, `FormattedDate`, ... */
  intl: IntlShape;
};

/**
 * Access to the messages of the currently selected UI language.
 *
 * Works inside and outside of `AppIntlProvider`; outside of it, messages fall back
 * to their English source strings.
 */
const useTranslation = (): TranslationApi => {
  const { intl, isFallback } = useIntlOrDefault();

  const t = useCallback<TranslateFunction>(
    (id, values) => {
      if (!id) {
        return id;
      }

      // Outside of `AppIntlProvider` (tests, preflight bundle) the id already is the
      // message; without interpolation values, skip the ICU formatting.
      if (isFallback && !values) {
        return id;
      }

      return intl.formatMessage({ id, defaultMessage: id }, stringifyValues(values) as Record<string, PrimitiveType>);
    },
    [intl, isFallback],
  );

  return useMemo(() => ({ t, intl }), [t, intl]);
};

export default useTranslation;
