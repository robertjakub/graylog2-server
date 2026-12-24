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
import { useContext } from 'react';
import { render, screen } from 'wrappedTestingLibrary';

import AppIntlProvider from 'i18n/AppIntlProvider';
import LanguageContext from 'i18n/LanguageContext';
import useTranslation from 'i18n/useTranslation';

jest.mock('api/preferences', () => ({
  saveUserPreferences: jest.fn(() => Promise.resolve()),
}));

type MockCurrentUser = {
  username: string;
  read_only: boolean;
  preferences: Record<string, unknown>;
};

// The snapshot object has to keep a stable reference, `useSyncExternalStore` requires it.
const mockCurrentUserSnapshot: { currentUser: MockCurrentUser | undefined } = { currentUser: undefined };

jest.mock('logic/users/CurrentUser', () => ({
  __esModule: true,
  default: {
    subscribe: jest.fn(() => () => {}),
    getState: jest.fn(() => mockCurrentUserSnapshot),
  },
}));

const TranslationProbe = () => {
  const { t } = useTranslation();
  const { locale, setLocale } = useContext(LanguageContext);

  return (
    <div>
      <span>{t('Log out')}</span>
      <span data-testid="current-locale">{locale}</span>
      <button type="button" onClick={() => setLocale('de-DE')}>
        Switch to German
      </button>
    </div>
  );
};

const renderWithProvider = () =>
  render(
    <AppIntlProvider>
      <TranslationProbe />
    </AppIntlProvider>,
  );

describe('AppIntlProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockCurrentUserSnapshot.currentUser = undefined;
    jest.clearAllMocks();
  });

  it('renders messages in the detected default locale', async () => {
    renderWithProvider();

    await screen.findByText('Log out');
    expect(screen.getByTestId('current-locale')).toHaveTextContent('en-US');
  });


  it('prefers the locale stored in the user preferences', async () => {
    mockCurrentUserSnapshot.currentUser = {
      username: 'admin',
      read_only: false,
      preferences: { locale: 'pl-PL' },
    };
    renderWithProvider();

    await screen.findByText('Wyloguj się');
    expect(screen.getByTestId('current-locale')).toHaveTextContent('pl-PL');
  });



  it('ignores invalid locales in the user preferences', async () => {
    mockCurrentUserSnapshot.currentUser = {
      username: 'admin',
      read_only: false,
      preferences: { locale: 'es-ES' },
    };
    renderWithProvider();

    await screen.findByText('Log out');
    expect(screen.getByTestId('current-locale')).toHaveTextContent('en-US');
  });
});

describe('useTranslation outside of AppIntlProvider', () => {
  it('falls back to the English source strings without throwing', async () => {
    render(<TranslationProbe />);

    await screen.findByText('Log out');
    expect(screen.getByTestId('current-locale')).toHaveTextContent('en-US');
  });
});
