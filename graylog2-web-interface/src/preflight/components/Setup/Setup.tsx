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
import styled from 'styled-components';

import useProductName from 'brand-customization/useProductName';
import DocsHelper from 'util/DocsHelper';
import Section from 'preflight/components/common/Section';
import DataNodesOverview from 'preflight/components/Setup/DataNodesOverview';
import DocumentationLink from 'components/support/DocumentationLink';
import ConfigurationWizard from 'preflight/components/ConfigurationWizard';
import { translate } from 'i18n/translate';

const P = styled.p`
  max-width: 700px;
`;

type Props = {
  setIsWaitingForStartup: React.Dispatch<React.SetStateAction<boolean>>;
};

const Setup = ({ setIsWaitingForStartup }: Props) => {
  const productName = useProductName();

  return (
    <>
      <Section title={translate('Welcome!')} titleOrder={1} dataTestid="welcome-section">
        <P>
          {translate(
            'It looks like you are starting {product} for the first time and have not configured a data node.',
            { product: productName },
          )}
          <br />
          {translate(
            'Data nodes allow you to index and search through all the messages in your {product} message database.',
            { product: productName },
          )}
        </P>
        <P>
          {translate(
            'You can either implement a {dataNodeLink} (recommended) or you can configure an {openSearchLink} node manually. For the manual OpenSearch configuration you need to adjust the {product} configuration and restart the {product} server. After the restart this page will not show up again.',
            {
              dataNodeLink: (
                <DocumentationLink
                  page={DocsHelper.PAGES.GRAYLOG_DATA_NODE}
                  text={translate('{productName} Data Node', { productName })}
                />
              ),
              openSearchLink: <DocumentationLink page={DocsHelper.PAGES.OPEN_SEARCH_SETUP} text="OpenSearch" />,
              product: productName,
            },
          )}
        </P>
      </Section>
      <Section title={translate('{product} Data Nodes', { product: productName })} titleOrder={2}>
        <DataNodesOverview />
        <ConfigurationWizard setIsWaitingForStartup={setIsWaitingForStartup} />
      </Section>
    </>
  );
};

export default Setup;
