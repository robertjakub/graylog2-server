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
import { useParams } from 'react-router-dom';

import { Link, ContentHeadRow, DocumentTitle, Spinner } from 'components/common';
import { Col } from 'components/bootstrap';
import OutputsComponent from 'components/outputs/OutputsComponent';
import Routes from 'routing/Routes';
import useStream from 'components/streams/hooks/useStream';
import useProductName from 'brand-customization/useProductName';
import MarketplaceLink from 'components/support/MarketplaceLink';
import useTranslation from 'i18n/useTranslation';

const StreamOutputsPage = () => {
  const { t } = useTranslation();
  const productName = useProductName();
  const { streamId } = useParams();
  const { data: stream } = useStream(streamId);

  if (!stream) {
    return <Spinner />;
  }

  return (
    <DocumentTitle title={t('Outputs for Stream {stream}', { stream: stream.title })}>
      <div>
        <ContentHeadRow className="content">
          <Col md={10}>
            <h1>{t('Outputs for Stream »{stream}«', { stream: stream.title })}</h1>

            <p className="description">
              {t(
                '{product} nodes can forward messages of streams via outputs. Launch or terminate as many outputs as you want here. You can also reuse outputs that are already running for other streams. A global view of all configured outputs is available {hereLink}.',
                { product: productName, hereLink: <Link to={Routes.SYSTEM.OUTPUTS}>{t('here')}</Link> },
              )}{' '}
              <MarketplaceLink prefix={t('You can find output plugins on')} />
              <br />
              <i>
                {t(
                  'Removing an output removes it from this stream but it will still be in the list of available outputs. Deleting an output globally will remove it from this and all other streams and terminate it. You can see all defined outputs in details at the {globalOutputListLink}.',
                  { globalOutputListLink: <Link to={Routes.SYSTEM.OUTPUTS}>{t('global output list')}</Link> },
                )}
              </i>
            </p>
          </Col>
        </ContentHeadRow>
        <OutputsComponent streamId={stream.id} />
      </div>
    </DocumentTitle>
  );
};

export default StreamOutputsPage;
