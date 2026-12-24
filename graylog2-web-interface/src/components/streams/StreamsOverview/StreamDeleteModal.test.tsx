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
import { render } from 'wrappedTestingLibrary';

import AppIntlProvider from 'i18n/AppIntlProvider';
import StreamDeleteModal from 'components/streams/StreamsOverview/StreamDeleteModal';

jest.mock('components/streams/StreamsOverview/hooks/useStreamDataLakeHasData', () => ({
  __esModule: true,
  default: () => ({ hasArchivedData: false, hasRetrievals: false }),
}));

jest.mock('components/streams/StreamsOverview/hooks/useIsStreamDataLakeEnabled', () => ({
  __esModule: true,
  default: () => false,
}));

jest.mock('hooks/usePluginEntities', () => ({
  __esModule: true,
  default: () => undefined,
}));

const STREAM_TITLE = 'Mein Test-Stream';

const renderModal = (locale: string) => {
  window.localStorage.setItem('locale', locale);

  return render(
    <AppIntlProvider>
      <StreamDeleteModal
        onDelete={jest.fn()}
        onCancel={jest.fn()}
        streamId="6b2ba9796b1321763ff1528d"
        streamTitle={STREAM_TITLE}
      />
    </AppIntlProvider>,
  );
};

describe('StreamDeleteModal', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it.each([
    ['en-US', 'remove stream'],
    ['de-DE', 'entfernen'],
    ['pl-PL', 'usunąć strumień'],
  ])('interpolates the stream title into the translated confirmation in %s', (_locale, expected) => {
    renderModal(_locale);

    const text = document.body.textContent ?? '';

    // the interpolated value must appear...
    expect(text).toContain(STREAM_TITLE);
    // ...and no raw ICU placeholder may leak into the rendered output
    expect(text).not.toContain('{streamTitle}');
    // the message must actually be translated, not fall back to English
    expect(text).toContain(expected);
  });
});
