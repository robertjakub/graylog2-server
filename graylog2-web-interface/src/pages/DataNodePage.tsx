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
import styled, { css } from 'styled-components';

import useParams from 'routing/useParams';
import RoutePaths from 'routing/Routes';
import DocsHelper from 'util/DocsHelper';
import { Alert, Row, Col, Label } from 'components/bootstrap';
import { DocumentTitle, IfPermitted, NoSearchResult, PageHeader, RelativeTime, Spinner } from 'components/common';
import { CertRenewalButton } from 'components/datanode/DataNodeConfiguration/CertificateRenewal';
import useDataNode from 'components/datanode/hooks/useDataNode';
import DataNodeActions from 'components/datanode/DataNodeList/DataNodeActions';
import DataNodeConfigurationEditor from 'components/datanode/configuration/DataNodeConfigurationEditor';
import ClusterConfigurationPageNavigation from 'components/cluster-configuration/ClusterConfigurationPageNavigation';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

const StyledHorizontalDl = styled.dl(
  ({ theme }) => css`
    margin: ${theme.spacings.md} 0;

    > dt {
      clear: left;
      float: left;
      margin-bottom: ${theme.spacings.md};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      width: 160px;
    }

    > *:not(dt) {
      margin-bottom: ${theme.spacings.md};
      margin-left: 140px;
    }
  `,
);
const ActionsCol = styled(Col)`
  text-align: right;
`;

const DataNodePage = () => {
  const { t } = useTranslation();
  const { dataNodeId } = useParams();
  const { data: datanode, isInitialLoading, error, refetch } = useDataNode(dataNodeId);

  if (isInitialLoading) {
    return <Spinner />;
  }

  if (!datanode) {
    return <NoSearchResult>Error: {error?.message}</NoSearchResult>;
  }

  const datanodeDisabled = datanode.datanode_status !== 'AVAILABLE';

  return (
    <DocumentTitle title={translate('Data Nodes: {hostname}', { hostname: datanode.hostname })}>
      <ClusterConfigurationPageNavigation />
      <PageHeader
        title={translate('Data Nodes: {hostname}', { hostname: datanode.hostname })}
        documentationLink={{
          title: translate('Data Nodes documentation'),
          path: DocsHelper.PAGES.GRAYLOG_DATA_NODE,
        }}
      />
      <Row className="content">
        <Col xs={12}>
          <Col xs={9}>
            <h2>{t('Details:')}</h2>
            <StyledHorizontalDl>
              <dt>{t('Hostname:')}</dt>
              <dd>{datanode.hostname}</dd>
              <dt>{t('Transport address:')}</dt>
              <dd>{datanode.transport_address || '-'}</dd>
              <dt>{t('Status:')}</dt>
              <dd>
                <Label
                  bsStyle={datanodeDisabled ? 'warning' : 'success'}
                  title={datanode.datanode_status}
                  aria-label={datanode.datanode_status}
                  role="button">
                  {datanode.datanode_status || 'N/A'}
                </Label>
              </dd>
              <dt>{t('Certificate valid until:')}</dt>
              <dd>
                {datanode.cert_valid_until ? <RelativeTime dateTime={datanode.cert_valid_until} /> : '-'}{' '}
                <CertRenewalButton nodeId={datanode.node_id} status={datanode.status} />
              </dd>
              <dt>{t('Datanode version:')}</dt>
              <dd>{datanode.datanode_version}</dd>
            </StyledHorizontalDl>
          </Col>
          <ActionsCol xs={3}>
            <DataNodeActions dataNode={datanode} refetch={refetch} displayAs="buttons" />
          </ActionsCol>
        </Col>
        {datanode.configuration_warnings?.length > 0 && (
          <Col xs={12}>
            <Alert bsStyle="warning" title={t('Configuration warnings')}>
              <ul>
                {datanode.configuration_warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          </Col>
        )}
      </Row>
      <IfPermitted permissions="clusterconfigentry:read">
        <DataNodeConfigurationEditor
          basePath={RoutePaths.SYSTEM.CLUSTER.DATANODE_SHOW(dataNodeId)}
          nodeId={datanode.node_id}>
          <h2>{t('Configuration')}</h2>
          <p>{t('Configure settings for {hostname}. Changes apply only to this Data Node.', { hostname: datanode.hostname })}</p>
        </DataNodeConfigurationEditor>
      </IfPermitted>
    </DocumentTitle>
  );
};

export default DataNodePage;
