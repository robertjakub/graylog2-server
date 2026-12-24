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

import DocsHelper from 'util/DocsHelper';
import DocumentationLink from 'components/support/DocumentationLink';
import Alert from 'components/bootstrap/Alert';
import { translate } from 'i18n/translate';

type Props = {
  featureName: string;
  wrapperClassName?: string | null | undefined;
};

const EnterprisePluginNotFound = ({ featureName, wrapperClassName = 'no-bm' }: Props) => (
  <Alert bsStyle="info" title={translate('Enterprise Feature')} className={wrapperClassName}>
    {translate('To use the {feature} functionality you need the {licenseLink} and the {pluginLink}.', {
      feature: <b>{featureName}</b>,
      licenseLink: (
        <a href="https://www.graylog.org/products/enterprise" rel="noopener noreferrer" target="_blank">
          {translate('Graylog Enterprise license')}
        </a>
      ),
      pluginLink: (
        <DocumentationLink page={DocsHelper.PAGES.ENTERPRISE_SETUP} text={translate('Graylog Enterprise plugin')} />
      ),
    })}
  </Alert>
);

export default EnterprisePluginNotFound;
