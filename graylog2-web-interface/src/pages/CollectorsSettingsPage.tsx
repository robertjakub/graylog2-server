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

import { DocumentTitle, PageHeader } from 'components/common';
import PreviewBadge from 'components/common/PreviewBadge';
import DocsHelper from 'util/DocsHelper';
import { CollectorsPageNavigation } from 'components/collectors/common';
import CollectorsSettings from 'components/collectors/settings/CollectorsSettings';
import { translate } from 'i18n/translate';

const CollectorsSettingsPage = () => (
  <DocumentTitle title={translate('Collectors Settings')}>
    <CollectorsPageNavigation />
    <PageHeader
      title={
        <>
          {translate('Collectors Settings')} <PreviewBadge />
        </>
      }
      documentationLink={{
        title: translate('Collectors documentation'),
        path: DocsHelper.PAGES.COLLECTORS,
      }}>
      <span>
        {translate(
          'Configure the endpoints and lifecycle settings for managed collectors. Collectors connect to these endpoints to receive configuration updates and send collected log data.',
        )}
      </span>
    </PageHeader>
    <CollectorsSettings />
  </DocumentTitle>
);

export default CollectorsSettingsPage;
