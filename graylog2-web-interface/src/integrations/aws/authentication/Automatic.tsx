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

import { Table } from 'components/bootstrap';
import { Icon } from 'components/common';
import { SectionTitle, SectionNote } from 'integrations/aws/common/sharedStyles';
import { translate } from 'i18n/translate';

const StyledTable = styled(Table)`
  margin: 0;
`;

const Automatic = () => (
  <StyledTable condensed>
    <thead>
      <tr>
        <td colSpan={2}>
          <SectionTitle>
            {translate('Automatic authentication will attempt each of the following in the listed order.')}
          </SectionTitle>
        </td>
      </tr>
    </thead>

    <tbody>
      <tr>
        <th>{translate('Environment variables')}</th>
        <td>
          <code>AWS_ACCESS_KEY_ID</code> and <code>AWS_SECRET_ACCESS_KEY</code>
        </td>
      </tr>
      <tr>
        <th>{translate('Java system properties')}</th>
        <td>
          <code>aws.accessKeyId</code> and <code>aws.secretKey</code>
        </td>
      </tr>
      <tr>
        <th>{translate('Default credential profiles file')}</th>
        <td>
          {translate('Typically located at')} <code>~/.aws/credentials</code>
        </td>
      </tr>
      <tr>
        <th>{translate('Amazon ECS container credentials')}</th>
        <td>
          {translate('Loaded from the Amazon ECS if the environment variable')}{' '}
          <code>AWS_CONTAINER_CREDENTIALS_RELATIVE_URI</code> {translate('is set')}
        </td>
      </tr>
      <tr>
        <th>{translate('Instance profile credentials')}</th>
        <td>{translate('Used on EC2 instances, and delivered through the Amazon EC2 metadata service')}</td>
      </tr>
    </tbody>

    <tfoot>
      <tr>
        <td colSpan={2}>
          <SectionNote>
            {translate('For more information, check out the')}{' '}
            <a
              href="https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-files.html"
              target="_blank"
              rel="noopener noreferrer">
              {translate('AWS Credential Configuration Documentation')} <Icon name="open_in_new" />
            </a>
          </SectionNote>
        </td>
      </tr>
    </tfoot>
  </StyledTable>
);

export default Automatic;
