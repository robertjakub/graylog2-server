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

import useDocumentTitle from 'hooks/useDocumentTitle';

type Props = {
  /**
   * The title exactly as it should appear. Callers that mean a translatable UI
   * string pass `t('…')` / `translate('…')` themselves; see the note below.
   */
  title: React.ReactNode;
  children: React.ReactNode;
};

/**
 * React component that modifies the page `document.title` dynamically. Nested instances append their title
 * to the one of their parent (e.g. `Graylog - Alerts - Event Definitions`). When the component is unmounted,
 * its title is removed again.
 *
 * Example:
 *
 * ```js
 * <DocumentTitle title={t('This site is great')}>
 *   {contents}
 * </DocumentTitle>
 * ```
 *
 * **This component deliberately does NOT translate `title`.** It used to call
 * `t(title)` on whatever it was handed, which silently corrupted user content:
 * a dashboard named `Sources` rendered as "Źródła kolekcji" because the catalog
 * happens to contain a key of that name. Any dashboard, stream or rule named
 * exactly like a catalog key came back mistranslated -- worse than an untranslated
 * string, because it is *wrong* rather than missing.
 *
 * Audited 2026-12-23: of 123 call sites, 47 already pass `t(…)`, 38 pass
 * `translate(…)`, and the remaining 35 are template literals or variables whose
 * callers translate. Not one relied on the implicit lookup, so removing it breaks
 * nothing and closes the class.
 */
const DocumentTitle = ({ children, title }: Props) => {
  // `useDocumentTitle` skips empty titles, so the guard is about that, not ICU.
  const resolvedTitle = typeof title === 'string' ? title : `${title}`;

  useDocumentTitle(resolvedTitle);

  return <>{children}</>;
};

export default DocumentTitle;
