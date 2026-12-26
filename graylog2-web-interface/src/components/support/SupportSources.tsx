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
import styled from 'styled-components';

import Icon from 'components/common/Icon';
import DocsHelper from 'util/DocsHelper';
import { translate } from 'i18n/translate';

import DocumentationLink from './DocumentationLink';

const SourcesList = styled.ul`
  margin: 0;
  padding: 0;
  margin-top: 5px;
`;

const SupportSources = () => (
  <div className="support-sources">
    <h2>{translate('Need help?')}</h2>
    <p>
      {translate('Do not hesitate to consult the Graylog community if your questions are not answered in the')}{' '}
      <DocumentationLink page={DocsHelper.PAGES.WELCOME} text={translate('documentation')} />.
    </p>

    <SourcesList>
      <li>
        <Icon name="group" />
        &nbsp;
        <a href="https://www.graylog.org/community-support/" target="_blank" rel="noopener noreferrer">
          {translate('Community support')}
        </a>
      </li>
      <li>
        <Icon name="bug_report" />
        &nbsp;&nbsp;
        <a href="https://github.com/Graylog2/graylog2-server/issues" target="_blank" rel="noopener noreferrer">
          {translate('Issue tracker')}
        </a>
      </li>
      <li>
        <Icon name="favorite" />
        &nbsp;
        <a href="https://www.graylog.org/professional-support" target="_blank" rel="noopener noreferrer">
          {translate('Professional support')}
        </a>
      </li>
    </SourcesList>
  </div>
);

export default SupportSources;
