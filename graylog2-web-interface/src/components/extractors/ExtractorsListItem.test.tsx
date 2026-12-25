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
import ExtractorsListItem from 'components/extractors/ExtractorsListItem';

jest.mock('hooks/useExtractors', () => ({
  __esModule: true,
  EXTRACTORS_QUERY_KEY: ['extractors'],
  deleteExtractor: jest.fn(() => Promise.resolve()),
}));

const EXTRACTOR_TITLE = 'Mein Test-Extractor';

const extractor = {
  id: 'ex-1',
  title: EXTRACTOR_TITLE,
  type: 'grok',
  cursor_strategy: 'cut',
  source_field: 'message',
  target_field: 'foo',
};

const renderItem = (locale: string) => {
  window.localStorage.setItem('locale', locale);

  return render(
    <AppIntlProvider>
      <ExtractorsListItem extractor={extractor} inputId="input-1" nodeId="node-1" />
    </AppIntlProvider>,
  );
};

// Dialog-render pattern (StreamDeleteModal.test.tsx). The confirmation used to
// be a raw window.confirm() template literal — untranslated browser chrome —
// and the action buttons were raw English; both are guarded here.
describe('ExtractorsListItem delete confirmation', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ['en-US', 'Delete', 'Delete Extractor', 'Really remove extractor "Mein Test-Extractor"?'],
    ['de-DE', 'Löschen', 'Extractor löschen', 'Extractor "Mein Test-Extractor" wirklich entfernen?'],
    ['pl-PL', 'Usuń', 'Usuń ekstraktor', 'Czy na pewno usunąć ekstraktor "Mein Test-Extractor"?'],
    ['fr-FR', 'Supprimer', 'Supprimer l’extracteur', 'Voulez-vous vraiment supprimer l’extracteur « Mein Test-Extractor » ?'],
  ])('renders title and confirmation translated in %s', async (_locale, deleteLabel, expectedTitle, expectedBody) => {
    renderItem(_locale);

    // EntityListItem renders the action buttons twice (desktop + mobile
    // layout, distinguished only by CSS classes) — click the first match
    const [deleteButton] = screen.getAllByRole('button', { name: deleteLabel });
    await userEvent.click(deleteButton);

    await waitFor(() => expect(document.body.textContent).toContain(expectedBody));

    const text = document.body.textContent ?? '';

    expect(text).toContain(expectedTitle);
    // the interpolated extractor title must appear...
    expect(text).toContain(EXTRACTOR_TITLE);
    // ...and no raw ICU placeholder may leak into the rendered output
    expect(text).not.toContain('{title}');
  });
});
