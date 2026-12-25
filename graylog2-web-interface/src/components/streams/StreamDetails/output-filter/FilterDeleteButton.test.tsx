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
import React from 'react';
import userEvent from '@testing-library/user-event';
import { render, screen, waitFor } from 'wrappedTestingLibrary';

import AppIntlProvider from 'i18n/AppIntlProvider';
import type { StreamOutputFilterRule } from 'components/streams/StreamDetails/output-filter/Types';
import FilterDeleteButton from 'components/streams/StreamDetails/output-filter/FilterDeleteButton';

jest.mock('components/streams/hooks/useStreamOutputRuleMutation', () => ({
  __esModule: true,
  default: jest.fn(() => ({ removeStreamOutputRule: jest.fn(() => Promise.resolve()) })),
}));
jest.mock('logic/telemetry/useSendTelemetry', () => ({
  __esModule: true,
  default: jest.fn(() => jest.fn()),
}));

const RULE_TITLE = 'Mein Test-Filter';

const filterRule: StreamOutputFilterRule = {
  id: 'rule-1',
  stream_id: 'stream-1',
  destination_type: 'drop',
  title: RULE_TITLE,
  description: '',
  status: 'enabled',
  rule: {} as StreamOutputFilterRule['rule'],
};

const renderButton = (locale: string) => {
  window.localStorage.setItem('locale', locale);

  return render(
    <AppIntlProvider>
      <FilterDeleteButton streamId="stream-1" filterOutputRule={filterRule} />
    </AppIntlProvider>,
  );
};

// Dialog-render pattern (StreamDeleteModal.test.tsx). The confirmation body
// was a raw template literal — an interpolated rule title inside English
// word order — so this is the regression guard for that leak class.
describe('FilterDeleteButton delete confirmation', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ['en-US', 'Delete Rule', 'Are you sure you want to delete the Mein Test-Filter rule?'],
    ['de-DE', 'Regel löschen', 'Möchten Sie die Regel "Mein Test-Filter" wirklich löschen?'],
    ['pl-PL', 'Usuń regułę', 'Czy na pewno chcesz usunąć regułę "Mein Test-Filter"?'],
    ['fr-FR', 'Supprimer la règle', 'Voulez-vous vraiment supprimer la règle « Mein Test-Filter » ?'],
  ])('renders title and confirmation translated in %s', async (_locale, expectedTitle, expectedBody) => {
    renderButton(_locale);

    // the only button before the dialog opens is the icon-only delete trigger
    await userEvent.click(screen.getByRole('button'));

    await waitFor(() => expect(document.body.textContent).toContain(expectedBody));

    const text = document.body.textContent ?? '';

    expect(text).toContain(expectedTitle);
    // the interpolated rule title must appear...
    expect(text).toContain(RULE_TITLE);
    // ...and no raw ICU placeholder may leak into the rendered output
    expect(text).not.toContain('{title}');
  });
});
