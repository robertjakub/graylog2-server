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

import { Alert } from 'components/bootstrap';
import { translate } from 'i18n/translate';

const InPlaceMigrationInfo = () => (
  <Alert bsStyle="info" title={translate('In-Place migration')}>
    {translate(
      'For In-Place migrations, please ensure the configuration of your Data Nodes in {conf}, specifically the {option} configuration option, points to the correct existing OpenSearch data directory on every node.',
      {
        conf: <code>{translate('datanode.conf')}</code>,
        option: <code>{translate('opensearch_data_location')}</code>,
      },
    )}
    <br />
    {translate(
      "During the time of the migration, both the Data Node's and the OpenSearch's system user will need to be able to access and write to the data directory. To ensure this, you can run for example",
    )}
    <br />
    <code>sudo chmod -R 757 &lt;your_data_directory&gt;</code>
  </Alert>
);
export default InPlaceMigrationInfo;
