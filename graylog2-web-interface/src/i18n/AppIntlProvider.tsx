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
import * as React from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { IntlProvider, useIntl } from 'react-intl';

import useExternalStore from 'hooks/useExternalStore';
import CurrentUser from 'logic/users/CurrentUser';
import Store from 'logic/local-storage/Store';
import { saveUserPreferences } from 'api/preferences';

import LanguageContext from './LanguageContext';
import { setMomentLocale } from './momentLocale';
import messagesByLocale from './messages';
import {
  DEFAULT_LOCALE,
  LOCALE_PREFERENCE_KEY,
  SUPPORTED_LOCALES,
  normalizeLocale,
  resolveLocale,
  type SupportedLocale,
} from './locales';
import { setCurrentIntl } from './translate';

// Only surface translation problems (e.g. missing messages) during development, so tests and
// production builds are not affected by them.
const onIntlError = (error: { message: string }) => {
  if (process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.warn(error.message);
  }
};

/**
 * Keeps the hook-free `translate()` escape hatch (see ./translate) in sync with the
 * active provider, so class components and module-level code can translate messages too.
 */
const IntlRegistrar = ({ children = undefined }: React.PropsWithChildren<{}>) => {
  const intl = useIntl();

  setCurrentIntl(intl);

  return <>{children}</>;
};

type Props = React.PropsWithChildren<{}>;

/**
 * Provides the UI language to the whole application.
 *
 * The locale is resolved in this order:
 * 1. the language stored in the user's server-side preferences (logged-in users),
 * 2. the language stored in localStorage (stored user choice, also used for logged-out
 *    and read-only users),
 * 3. the browser language, if it matches a supported locale,
 * 4. `DEFAULT_LOCALE` (`en-US`).
 *
 * Changing the language persists the choice to localStorage and, for logged-in users,
 * to their server-side user preferences, following the `usePersistedSetting` pattern.
 */
const AppIntlProvider = ({ children = undefined }: Props) => {
  const currentUser = useExternalStore(CurrentUser, (state) => state.currentUser);
  // The language the user has explicitly chosen during this session; it wins over the stored
  // and server-side values until the page is reloaded.
  const [chosenLocale, setChosenLocale] = useState<SupportedLocale | undefined>(undefined);

  // A language stored in the user's server-side preferences wins over the local ones, so the
  // choice is shared across browsers and devices. Read-only users only use local storage,
  // mirroring `usePersistedSetting`.
  const serverLocale = currentUser?.read_only ? undefined : normalizeLocale(currentUser?.preferences?.locale);

  // Keep the local fallback in sync with the server-side preference, so logged-out views and
  // read-only users use the same language.
  useEffect(() => {
    if (serverLocale && Store.get(LOCALE_PREFERENCE_KEY) !== serverLocale) {
      Store.set(LOCALE_PREFERENCE_KEY, serverLocale);
    }
  }, [serverLocale]);

  const locale = chosenLocale ?? serverLocale ?? resolveLocale(Store.get(LOCALE_PREFERENCE_KEY));

  // Sync moment's global formatter locale before any child renders formatted dates; a
  // locale change re-renders this provider, so the sync always precedes child renders.
  setMomentLocale(locale);

  const setLocale = useCallback(
    (nextLocale: string) => {
      const resolvedLocale = normalizeLocale(nextLocale) ?? DEFAULT_LOCALE;

      setChosenLocale(resolvedLocale);
      Store.set(LOCALE_PREFERENCE_KEY, resolvedLocale);

      const username = currentUser?.username;

      if (username && !currentUser?.read_only) {
        saveUserPreferences(username, { ...currentUser.preferences, locale: resolvedLocale }, undefined, false);
      }
    },
    [currentUser],
  );

  const contextValue = useMemo(() => ({ locale, setLocale, supportedLocales: SUPPORTED_LOCALES }), [locale, setLocale]);

  return (
    <LanguageContext.Provider value={contextValue}>
      <IntlProvider
        locale={locale}
        defaultLocale={DEFAULT_LOCALE}
        messages={messagesByLocale[locale]}
        onError={onIntlError}>
        {/* The key forces a clean remount of the tree when the language changes, so even
            components using the hook-free translate() escape hatch pick up new messages. */}
        <IntlRegistrar key={locale}>{children}</IntlRegistrar>
      </IntlProvider>
    </LanguageContext.Provider>
  );
};

export default AppIntlProvider;
