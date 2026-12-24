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

import { DocumentTitle, PageHeader } from 'components/common';
import ConfigurationForm from 'components/sidecars/configuration-forms/ConfigurationForm';
import SidecarsPageNavigation from 'components/sidecars/common/SidecarsPageNavigation';
import DocsHelper from 'util/DocsHelper';
import { translate } from 'i18n/translate';

const SidecarNewConfigurationPage = () => (
  <DocumentTitle title={translate('New Collector Configuration')}>
    <SidecarsPageNavigation />
    <PageHeader
      title={translate('New Collector Configuration')}
      documentationLink={{
        title: translate('Sidecar documentation'),
        path: DocsHelper.PAGES.COLLECTOR_SIDECAR,
      }}>
      <span>{translate('Some words about collector configurations.')}</span>
    </PageHeader>
    <ConfigurationForm action="create" />
  </DocumentTitle>
);

export default SidecarNewConfigurationPage;
