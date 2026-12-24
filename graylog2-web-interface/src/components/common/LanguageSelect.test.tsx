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
import userEvent from '@testing-library/user-event';
import { render, screen, within } from 'wrappedTestingLibrary';

import Store from 'logic/local-storage/Store';
import AppIntlProvider from 'i18n/AppIntlProvider';
import LanguageContext from 'i18n/LanguageContext';
import LanguageSelect from 'components/common/LanguageSelect';
import { SUPPORTED_LOCALES } from 'i18n/locales';

describe('LanguageSelect', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders all supported languages with their display names', async () => {
    render(
      <AppIntlProvider>
        <LanguageSelect showLabel />
      </AppIntlProvider>,
    );

    const select = await screen.findByLabelText('Language');

    expect(select).toHaveValue('en-US');
    expect(within(select).getByRole('option', { name: 'English' })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: 'Deutsch' })).toBeInTheDocument();
    expect(within(select).getByRole('option', { name: 'Polski' })).toBeInTheDocument();
    expect(screen.getByText('Language')).toBeInTheDocument();
  });

  it('changes the UI language and persists the choice', async () => {
    const user = userEvent.setup();

    render(
      <AppIntlProvider>
        <LanguageSelect />
      </AppIntlProvider>,
    );

    const select = await screen.findByLabelText('Language');
    expect(select).toHaveValue('en-US');

    await user.selectOptions(select, 'pl-PL');

    expect(select).toHaveValue('pl-PL');
    expect(Store.get('locale')).toBe('pl-PL');
  });

  it('calls setLocale with the selected language', async () => {
    const user = userEvent.setup();
    const setLocale = jest.fn();

    render(
      <LanguageContext.Provider value={{ locale: 'en-US', setLocale, supportedLocales: SUPPORTED_LOCALES }}>
        <LanguageSelect />
      </LanguageContext.Provider>,
    );

    await user.selectOptions(screen.getByLabelText('Language'), 'de-DE');

    expect(setLocale).toHaveBeenCalledWith('de-DE');
  });
});
