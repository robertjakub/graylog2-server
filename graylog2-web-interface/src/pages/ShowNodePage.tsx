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
import { useQuery } from '@tanstack/react-query';

import { NodeMaintenanceDropdown, NodeOverview } from 'components/nodes';
import { DocumentTitle, PageHeader, Spinner } from 'components/common';
import { fetchInputStates } from 'hooks/useInputsStates';
import useInputTypesDescriptions from 'hooks/useInputTypesDescriptions';
import useClusterOverview, { fetchNodeJvm } from 'hooks/useClusterOverview';
import { NODES_REFETCH_INTERVAL, useClusterNode } from 'hooks/useClusterNodes';
import useParams from 'routing/useParams';
import usePluginList from 'hooks/usePluginList';
import useProductName from 'brand-customization/useProductName';
import NotFoundPage from 'pages/NotFoundPage';
import useTranslation from 'i18n/useTranslation';

const ShowNodePage = () => {
  const { t } = useTranslation();
  const productName = useProductName();
  const { nodeId } = useParams<{ nodeId: string }>();
  const { data: inputDescriptions } = useInputTypesDescriptions();
  const { node, isNotFound } = useClusterNode(nodeId, { refetchInterval: NODES_REFETCH_INTERVAL });
  const isKnownNode = node !== undefined;
  const { data: clusterOverview } = useClusterOverview();
  const { pluginList, isLoading: isLoadingPlugins } = usePluginList(isKnownNode ? nodeId : undefined);
  const { data: jvmInformation } = useQuery({
    queryKey: ['jvm', nodeId],
    queryFn: () => fetchNodeJvm(nodeId),
    enabled: isKnownNode,
  });
  const { data: inputStates } = useQuery({
    queryKey: ['inputs', 'states', nodeId],
    queryFn: () =>
      fetchInputStates().then((allInputStates) => {
        const filteredInputStates = [];

        Object.keys(allInputStates).forEach((inputId) => {
          const inputObject = allInputStates[inputId][nodeId];

          if (inputObject) {
            filteredInputStates.push(inputObject);
          }
        });

        return filteredInputStates;
      }),
    enabled: isKnownNode,
  });

  const systemOverview = clusterOverview?.[nodeId];

  if (isNotFound) {
    return <NotFoundPage displayPageLayout={false} />;
  }

  if (!node) {
    return <Spinner />;
  }

  if (!systemOverview || isLoadingPlugins) {
    return <Spinner />;
  }

  const title = (
    <span>
      Node {node.short_node_id} / {node.hostname}
    </span>
  );

  return (
    <DocumentTitle
      title={t('Node {shortNodeId} / {hostname}', { shortNodeId: node.short_node_id, hostname: node.hostname })}>
      <div>
        <PageHeader title={title} actions={<NodeMaintenanceDropdown node={node} />}>
          <span>
            {t('This page shows details of a {product} server node that is active and reachable in your cluster.', {
              product: productName,
            })}
            <br />
            {node.is_leader ? (
              <span>{t('This is the leader node.')}</span>
            ) : (
              <span>
                This is <em>{t('not')}</em> the leader node.
              </span>
            )}
          </span>
        </PageHeader>
        <NodeOverview
          node={node}
          systemOverview={systemOverview}
          jvmInformation={jvmInformation}
          plugins={pluginList?.plugins}
          inputStates={inputStates}
          inputDescriptions={inputDescriptions as any}
        />
      </div>
    </DocumentTitle>
  );
};

export default ShowNodePage;
