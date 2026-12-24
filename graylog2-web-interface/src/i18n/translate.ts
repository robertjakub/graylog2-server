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
import { isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { IntlShape } from 'react-intl';
import { createIntl } from 'react-intl';

import { DEFAULT_LOCALE } from 'i18n/locales';

let currentIntl: IntlShape | null = null;

// Used when no `AppIntlProvider` is mounted (preflight bundle, tests): message ids are the
// English source strings, so messages fall back to English, but interpolations and plurals
// are still formatted correctly.
const fallbackIntl: IntlShape = createIntl({ locale: DEFAULT_LOCALE, messages: {}, onError: () => {} });

/**
 * Registers the active `IntlShape` so code outside of function components
 * (class components, module-level constants, expression-bodied helpers) can
 * translate messages without hooks. `AppIntlProvider` calls this on every
 * render; components using `useTranslation` never need it.
 */
export const setCurrentIntl = (intl: IntlShape | null) => {
  currentIntl = intl;
};

/**
 * The locale currently used to render the UI, for helpers that run outside of
 * React (number formatting). `AppIntlProvider` re-registers `currentIntl` on
 * every render, so this tracks locale switches without a hook.
 */
export const getCurrentLocale = (): string => currentIntl?.locale ?? DEFAULT_LOCALE;

/**
 * Converts non-primitive interpolation values (e.g. `Error` objects) to their string
 * representation, mirroring what template literals (`${error}`) used to produce.
 * Numbers are kept as numbers so ICU plural selection keeps working.
 */
export const stringifyValues = (
  values?: Record<string, unknown>,
): Record<string, string | number | ReactNode> | undefined => {
  if (!values) {
    return undefined;
  }

  const result: Record<string, string | number | ReactNode> = {};

  for (const [key, value] of Object.entries(values)) {
    if (isValidElement(value)) {
      // React elements are rich-text interpolation values: pass them through untouched
      // so react-intl renders them inline instead of stringifying to "[object Object]".
      result[key] = value;
    } else {
      result[key] = typeof value === 'string' || typeof value === 'number' ? value : String(value);
    }
  }

  return result;
};

/**
 * Hook-free translation. Falls back to the message id (the English source
 * string) when no provider is mounted or the key is missing, mirroring the
 * behavior of `useTranslation`.
 */
export const translate = (id: string, values?: Record<string, unknown>): string => {
  if (!id) {
    return id;
  }

  const intl = currentIntl;

  if (!intl) {
    // No provider mounted (tests, preflight bundle): without interpolation values the
    // id already is the message, so skip the (relatively expensive) ICU formatting.
    return values
      ? fallbackIntl.formatMessage(
          { id, defaultMessage: id },
          stringifyValues(values) as unknown as Record<string, string>,
        )
      : id;
  }

  return intl.formatMessage({ id, defaultMessage: id }, stringifyValues(values) as unknown as Record<string, string>);
};
