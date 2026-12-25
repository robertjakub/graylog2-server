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
import SelectEntitiesContext from 'components/common/EntityDataTable/contexts/SelectEntitiesContext';
import TemplateActions from 'components/indices/IndexSetTemplates/TemplateActions';

jest.mock('components/indices/IndexSetTemplates/hooks/useTemplateMutation', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    deleteTemplate: jest.fn(() => Promise.resolve()),
    setAsDefault: jest.fn(() => Promise.resolve()),
  })),
}));

const TEMPLATE_TITLE = 'Mein Test-Template';

const contextValue = {
  selectedEntities: [] as Array<string>,
  setSelectedEntities: jest.fn(),
  selectEntity: jest.fn(),
  deselectEntity: jest.fn(),
  toggleEntitySelect: jest.fn(),
  isAllRowsSelected: false,
  isSomeRowsSelected: false,
};

const renderTemplateActions = (locale: string) => {
  window.localStorage.setItem('locale', locale);

  return render(
    <AppIntlProvider>
      <SelectEntitiesContext.Provider value={contextValue}>
        <TemplateActions id="tpl-1" title={TEMPLATE_TITLE} built_in={false} isDefault={false} isEnabled />
      </SelectEntitiesContext.Provider>
    </AppIntlProvider>,
  );
};

// Dialog-render pattern (StreamDeleteModal.test.tsx): open the More actions
// dropdown, pick Delete, then assert the composed dialog text in every locale.
// The dialog title is a template literal at the call site — exactly the shape
// that leaks English while every gate stays green.
describe('TemplateActions delete confirmation', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ['en-US', 'More actions', 'Delete', 'Deleting "Mein Test-Template"', 'You are about to delete the template'],
    ['de-DE', 'Weitere Aktionen', 'Löschen', '"Mein Test-Template" wird gelöscht', 'Vorlage'],
    ['pl-PL', 'Więcej akcji', 'Usuń', 'Usuwanie "Mein Test-Template"', 'Zamierzasz usunąć szablon'],
    ['fr-FR', 'Plus d’actions', 'Supprimer', 'Suppression de « Mein Test-Template »', 'sur le point de supprimer le modèle'],
  ])(
    'renders trigger, title and confirmation translated in %s',
    async (_locale, moreLabel, deleteLabel, expectedTitle, expectedBody) => {
      renderTemplateActions(_locale);

      await userEvent.click(screen.getByRole('button', { name: moreLabel }));
      await userEvent.click(await screen.findByRole('menuitem', { name: deleteLabel }));

      await waitFor(() => expect(document.body.textContent).toContain(expectedBody));

      const text = document.body.textContent ?? '';

      expect(text).toContain(expectedTitle);
      // the interpolated template title must appear...
      expect(text).toContain(TEMPLATE_TITLE);
      // ...and no raw ICU placeholder may leak into the rendered output
      expect(text).not.toContain('{title}');
    },
  );
});
