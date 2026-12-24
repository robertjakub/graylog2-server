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
import { render, screen, within } from 'wrappedTestingLibrary';

import AppIntlProvider from 'i18n/AppIntlProvider';
import LanguageSelect from 'components/common/LanguageSelect';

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
    expect(screen.getByText('Language')).toBeInTheDocument();
  });


});
