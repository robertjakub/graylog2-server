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

import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from 'i18n/locales';

export type LanguageContextValue = {
  /** The locale currently used to render the UI. */
  locale: SupportedLocale;
  /** Changes the UI language and persists the choice. */
  setLocale: (locale: string) => void;
  /** All languages the UI can be rendered in. */
  supportedLocales: ReadonlyArray<SupportedLocale>;
};

const LanguageContext = React.createContext<LanguageContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  supportedLocales: SUPPORTED_LOCALES,
});

export default LanguageContext;
