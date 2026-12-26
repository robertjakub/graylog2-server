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

import { Alert } from 'components/bootstrap';
import StreamRulesEditor from 'components/streamrules/StreamRulesEditor';
import { DocumentTitle, PageHeader, Spinner } from 'components/common';
import useQuery from 'routing/useQuery';
import DocsHelper from 'util/DocsHelper';
import useStream from 'components/streams/hooks/useStream';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

const StreamEditPage = () => {
  const { t } = useTranslation();
  const params = useParams<{ streamId: string }>();
  const query = useQuery() as { index: string; message_id: string };
  const { data: stream } = useStream(params.streamId);

  if (!stream) {
    return <Spinner />;
  }

  return (
    <DocumentTitle title={translate('Rules of Stream {title}', { title: stream.title })}>
      <div>
        <PageHeader
          title={<span>{t('Rules of Stream {title}', { title: stream.title })}</span>}
          documentationLink={{
            title: translate('Streams documentation'),
            path: DocsHelper.PAGES.STREAMS,
          }}>
          <span>
            {t(
              'This screen is dedicated to an easy and comfortable creation and manipulation of stream rules. You can see the effect configured stream rules have on message matching here.',
            )}
          </span>
        </PageHeader>

        {!stream.is_default && (
          <StreamRulesEditor streamId={params.streamId} messageId={query.message_id} index={query.index} />
        )}

        {stream.is_default && (
          <div className="row content">
            <div className="col-md-12">
              <Alert bsStyle="danger">{t('The default stream cannot be edited.')}</Alert>
            </div>
          </div>
        )}
      </div>
    </DocumentTitle>
  );
};

export default StreamEditPage;
