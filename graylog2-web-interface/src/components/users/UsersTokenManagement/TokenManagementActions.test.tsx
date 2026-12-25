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
import asMock from 'helpers/mocking/AsMock';
import usePermissions from 'hooks/usePermissions';
import TokenActions from 'components/users/UsersTokenManagement/TokenManagementActions';

jest.mock('components/users/UsersTokenManagement/hooks/useDeleteTokenMutation', () => ({
  __esModule: true,
  default: jest.fn(() => ({ deleteToken: jest.fn(() => Promise.resolve()) })),
}));
jest.mock('hooks/usePermissions');

const TOKEN_NAME = 'Mein Test-Token';

const renderTokenActions = (locale: string) => {
  window.localStorage.setItem('locale', locale);

  return render(
    <AppIntlProvider>
      <TokenActions userId="user-1" username="admin" tokenId="token-1" tokenName={TOKEN_NAME} />
    </AppIntlProvider>,
  );
};

// The dialog-render pattern from StreamDeleteModal.test.tsx: force the locale
// via localStorage, render in AppIntlProvider, assert against the composed
// body text. Catches untranslated buttons, leaked ICU placeholders and
// fall-back-to-English confirmations in one place.
describe('TokenActions delete confirmation', () => {
  beforeEach(() => {
    asMock(usePermissions).mockReturnValue({ isPermitted: () => true, isAnyPermitted: () => true, isAdmin: false });
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ['en-US', 'Delete', 'Deleting token', 'You are about to delete the token'],
    ['de-DE', 'Löschen', 'Token wird gelöscht', 'Begriff, das Token'],
    ['pl-PL', 'Usuń', 'Usuwanie tokenu', 'Zamierzasz usunąć token'],
    ['fr-FR', 'Supprimer', 'Suppression du Token', 'sur le point de supprimer le Token'],
  ])(
    'renders the trigger, title and confirmation translated in %s',
    async (_locale, triggerLabel, expectedTitle, expectedBody) => {
      renderTokenActions(_locale);

      // the trigger button itself must be translated (was a raw "Delete")
      await userEvent.click(screen.getByRole('button', { name: triggerLabel }));

      await waitFor(() => expect(document.body.textContent).toContain(expectedBody));

      const text = document.body.textContent ?? '';

      expect(text).toContain(expectedTitle);
      // the interpolated token name must appear...
      expect(text).toContain(TOKEN_NAME);
      // ...and no raw ICU placeholder may leak into the rendered output
      expect(text).not.toContain('{name}');
    },
  );
});
