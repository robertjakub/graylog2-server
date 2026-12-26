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

import ProductName from 'brand-customization/ProductName';
import { Alert } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import { translate } from 'i18n/translate';

const Paragraph = styled.p(
  ({ theme }) => css`
    margin-bottom: ${theme.spacings.sm};

    &:last-child {
      margin-bottom: 0;
    }
  `,
);

type Props = {
  currentVersion: string | undefined;
  targetVersion: string | undefined;
  numberOfDataNodes: number;
  isRollingUpgrade: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

const versionSummary = (currentVersion: string | undefined, targetVersion: string | undefined) =>
  currentVersion && targetVersion ? (
    <>
      from <strong>{currentVersion}</strong> to <strong>{targetVersion}</strong>
    </>
  ) : (
    <>{translate('to the target version')}</>
  );

const StartUpgradeConfirmDialog = ({
  currentVersion,
  targetVersion,
  numberOfDataNodes,
  isRollingUpgrade,
  isSubmitting,
  onCancel,
  onConfirm,
}: Props) =>
  isRollingUpgrade ? (
    <ConfirmDialog
      show
      title={translate('Start OpenSearch rolling upgrade?')}
      btnConfirmText={translate('Start rolling upgrade')}
      isAsyncSubmit
      isSubmitting={isSubmitting}
      onCancel={onCancel}
      onConfirm={onConfirm}
      submitLoadingText={translate('Starting...')}>
      <Alert bsStyle="warning" title={translate('This restarts every Data Node, one at a time')}>
        <Paragraph>
          {translate(
            'Each of your {count, plural, one{# Data Node} other{# Data Nodes}} will be upgraded and restarted one at a time to move its embedded OpenSearch {version}.',
            { count: numberOfDataNodes, version: versionSummary(currentVersion, targetVersion) },
          )}
        </Paragraph>
        <Paragraph>
          {translate(
            'Shard allocation is paused during each restart, so the cluster stays available — but indexing and search may be briefly degraded while a node leaves and rejoins.',
          )}
        </Paragraph>
        <Paragraph>
          After each node the upgrade waits for the cluster to return to green before continuing. If that takes too long
          it pauses and waits for you to resume.
        </Paragraph>
        <Paragraph>{translate('Once started, it cannot be rolled back to the previous version.')}</Paragraph>
      </Alert>
      <p>{translate('Make sure the cluster is healthy (green) before proceeding.')}</p>
    </ConfirmDialog>
  ) : (
    <ConfirmDialog
      show
      title={translate("Restart Data Nodes' OpenSearch?")}
      btnConfirmText={translate('Restart')}
      isAsyncSubmit
      isSubmitting={isSubmitting}
      onCancel={onCancel}
      onConfirm={onConfirm}
      submitLoadingText={translate('Restarting...')}>
      <Alert bsStyle="danger" title={translate('Fewer than 3 Data Nodes — this is a full restart, not a rolling one')}>
        <Paragraph>
          {translate(
            "With fewer than 3 Data Nodes, OpenSearch can't stay available by restarting one node at a time. All your Data Nodes restart together to move OpenSearch {version}, so the storage backend is {unavailable} until they finish — search and indexing are interrupted.",
            {
              version: versionSummary(currentVersion, targetVersion),
              unavailable: <strong>{translate('unavailable')}</strong>,
            },
          )}
        </Paragraph>
        <Paragraph>
          {translate(
            "While OpenSearch is down, incoming messages pile up in the disk journal on each {product} node. If the outage outlasts the journal's size or age limit, ingestion stalls and messages can be dropped — only proceed if the journal has enough headroom for the expected downtime.",
            { product: <ProductName /> },
          )}
        </Paragraph>
        <Paragraph>{translate('Once started, it cannot be rolled back to the previous version.')}</Paragraph>
      </Alert>
      <p>{translate('Proceed only if you can tolerate the downtime.')}</p>
    </ConfirmDialog>
  );

export default StartUpgradeConfirmDialog;
