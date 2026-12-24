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

import type QueryResult from 'views/logic/QueryResult';
import ViewTypeLabel from 'views/components/ViewTypeLabel';
import useViewType from 'views/hooks/useViewType';
import useViewMetadata from 'views/hooks/useViewMetadata';
import { MoreActionsIcon } from 'components/common/MoreActions';
import useTranslation from 'i18n/useTranslation';

import SearchResultOverview from './SearchResultOverview';

import SectionInfo from '../SectionInfo';
import SectionSubheadline from '../SectionSubheadline';

type Props = {
  results: QueryResult;
};

const ViewDescription = ({ results }: Props) => {
  const { t } = useTranslation();
  const viewMetadata = useViewMetadata();
  const isAdHocSearch = !viewMetadata.id;
  const viewType = useViewType();
  const viewTypeLabel = viewType ? ViewTypeLabel({ type: viewType }) : '';

  const resultsSection = (
    <>
      <SectionSubheadline>{t('Execution')}</SectionSubheadline>

      <SearchResultOverview results={results} />
    </>
  );

  if (isAdHocSearch) {
    return (
      <>
        <SectionInfo>
          {t('Save the search or export it to a dashboard to add a custom summary and description.')}
        </SectionInfo>
        {resultsSection}
      </>
    );
  }

  return (
    <>
      {(!viewMetadata.summary || !viewMetadata.description) && (
        <SectionInfo>
          {t(
            'To add a description and summary for this {view} click on the {icon} icon in the search bar to open its action menu. The action menu includes the option "Edit metadata".',
            { view: viewTypeLabel, icon: <MoreActionsIcon /> },
          )}
        </SectionInfo>
      )}
      {resultsSection}
      <SectionSubheadline>{t('Search')}</SectionSubheadline>
      <p>
        {viewMetadata.summary || (
          <i>{t('This {viewType} has no summary.', { viewType: viewTypeLabel })}</i>
        )}
      </p>
      <p>
        {viewMetadata.description || (
          <i>{t('This {viewType} has no description.', { viewType: viewTypeLabel })}</i>
        )}
      </p>
    </>
  );
};

export default ViewDescription;
