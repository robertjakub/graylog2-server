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
import { act, render } from 'wrappedTestingLibrary';

import AppIntlProvider from 'i18n/AppIntlProvider';
import asMock from 'helpers/mocking/AsMock';
import { fetchStreams } from 'api/streams';

import IndexSetDeletionForm from './IndexSetDeletionForm';

jest.mock('api/streams', () => ({
  fetchStreams: jest.fn(),
}));

const INDEX_SET = { id: 'set-1', title: 'Example Index Set', default: false };

// Dialog-render pattern (StreamDeleteModal.test.tsx): the form is opened
// imperatively via its ref, so wrap open() in act() and let the fetchStreams
// promise settle inside it before asserting the composed modal text.
const renderDeletionForm = async (locale: string, indexSet: any, streams: Array<any> = []) => {
  asMock(fetchStreams).mockResolvedValue(streams);
  window.localStorage.setItem('locale', locale);

  const ref = React.createRef<IndexSetDeletionForm>();

  render(
    <AppIntlProvider>
      <IndexSetDeletionForm ref={ref} indexSet={indexSet} onDelete={jest.fn()} />
    </AppIntlProvider>,
  );

  await act(async () => {
    ref.current?.open();
  });
};

describe('IndexSetDeletionForm', () => {
  afterEach(() => {
    window.localStorage.clear();
    jest.clearAllMocks();
  });

  describe('default index set', () => {
    it.each([
      [
        'en-US',
        'Delete index set "Example Index Set"?',
        'Unable to delete the index set because it is the default index set!',
      ],
      [
        'de-DE',
        'Index-Set "Example Index Set" löschen?',
        'Das Index-Set kann nicht gelöscht werden, da es das Standard-Index-Set ist!',
      ],
      [
        'pl-PL',
        'Czy na pewno chcesz usunąć zestaw indeksów "Example Index Set"?',
        'Nie można usunąć zestawu indeksów, ponieważ jest to domyślny zestaw indeksów!',
      ],
      [
        'fr-FR',
        'Supprimer le jeu d’index « Example Index Set » ?',
        'Impossible de supprimer le jeu d’index car il s’agit du jeu d’index par défaut !',
      ],
    ])('renders title and refusal translated in %s', async (locale, expectedTitle, expectedAlert) => {
      await renderDeletionForm(locale, { ...INDEX_SET, default: true });

      const text = document.body.textContent ?? '';

      // the title interpolates the index-set name — it was a raw template
      // literal before, so this is the regression guard for the leak
      expect(text).toContain(expectedTitle);
      expect(text).toContain(expectedAlert);
      expect(text).toContain('Example Index Set');
    });
  });

  describe('index set with assigned streams', () => {
    const streams = [{ id: 'stream-1', title: 'Events', index_set_id: 'set-1' }];

    it.each([
      ['de-DE', 'Der Index-Set kann nicht gelöscht werden, da ihm Streams zugewiesen sind.', 'Zugeordnete Streams:'],
      [
        'pl-PL',
        'Nie można usunąć zestawu indeksów, ponieważ ma przypisane strumienie.',
        'Przypisane strumienie:',
      ],
      [
        'fr-FR',
        'Impossible de supprimer le jeu d’index car il a des flux assignés.',
        'Flux assignés :',
      ],
    ])('renders the refusal and the stream list translated in %s', async (locale, expectedAlert, expectedHeading) => {
      await renderDeletionForm(locale, INDEX_SET, streams);

      const text = document.body.textContent ?? '';

      expect(text).toContain(expectedAlert);
      expect(text).toContain(expectedHeading);
      // stream titles are user content and must NOT be translated
      expect(text).toContain('Events');
    });
  });
});
