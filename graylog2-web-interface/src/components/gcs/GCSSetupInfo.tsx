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
import styled, { css } from 'styled-components';

import { Alert } from 'components/bootstrap';
import { ExternalLink } from 'components/common';
import { translate } from 'i18n/translate';

const StyledOl = styled.ol(
  ({ theme }) => css`
    padding-left: 20px;

    > li {
      margin-bottom: ${theme.spacings.sm};
    }

    > li:last-child {
      margin-bottom: 0;
    }
  `,
);

const GCSSetupInfo = () => (
  <Alert bsStyle="info">
    <p>{translate('To setup a Google Cloud Storage backend, the steps are as follows:')} </p>
    <StyledOl>
      <li>
        {translate(
          "Create a Google Cloud Storage Bucket with a unique name - see Google's documentation on {link}. The default Standard Storage Class is recommended.",
          {
            link: (
              <ExternalLink href="https://cloud.google.com/storage/docs/creating-buckets">
                {translate('Buckets')}
              </ExternalLink>
            ),
          },
        )}
      </li>
      <li>
        {translate(
          "Create a Google Cloud Service Account, with permissions to read/write/delete from that Bucket - see Google's documentation on {link}.",
          {
            link: (
              <ExternalLink href="https://cloud.google.com/iam/docs/service-account-overview">
                {translate('Service Accounts')}
              </ExternalLink>
            ),
          },
        )}
      </li>
      <li>
        {translate(
          'Set up Application Default credentials on all Graylog nodes. The method differs depending on how your cluster is hosted - see Google documentation on {link}.',
          {
            link: (
              <ExternalLink href="https://cloud.google.com/docs/authentication/provide-credentials-adc#how-to">
                {translate('Setting up Application Default credentials')}
              </ExternalLink>
            ),
          },
        )}
      </li>
      <li>
        {translate(
          'On this page, you are now ready to set up a Google Cloud Storage Backend. You will need to provide the unique name of the Google Cloud storage created during the first step.',
        )}
      </li>
    </StyledOl>
  </Alert>
);

export default GCSSetupInfo;
