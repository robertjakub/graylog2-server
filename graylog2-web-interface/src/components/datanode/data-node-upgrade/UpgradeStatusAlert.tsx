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

import { Alert } from 'components/bootstrap';
import { Icon, Spinner } from 'components/common';
import type { OpenSearchUpgradeStatus } from 'components/datanode/opensearch-upgrade/hooks/useOpenSearchUpgradeStatus';
import assertUnreachable from 'logic/assertUnreachable';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type Props = {
  currentOpenSearchVersion: string | undefined;
  status: OpenSearchUpgradeStatus;
  unavailableDataNodeCount: number;
};

const ALERT_STYLE: Record<OpenSearchUpgradeStatus, 'info' | 'success' | 'warning'> = {
  upgrading: 'info',
  checking: 'info',
  error: 'warning',
  outdated: 'warning',
  unconfirmed: 'warning',
  'up-to-date': 'success',
};

const OpenSearchStatusLine = ({ currentOpenSearchVersion, status, unavailableDataNodeCount }: Props) => {
  const { t } = useTranslation();
  switch (status) {
    case 'checking':
      return (
        <p>
          <Spinner text={t('Checking OpenSearch status...')} />
        </p>
      );
    case 'upgrading':
      return (
        <p>
          <Icon name="info" /> {t('OpenSearch rolling upgrade is in progress.')}
        </p>
      );
    case 'error':
      return (
        <p>
          <Icon name="warning" bsStyle="warning" /> {t("Could not check Data Nodes' embedded OpenSearch version.")}
        </p>
      );
    case 'unconfirmed':
      return (
        <p>
          <Icon name="warning" bsStyle="warning" />{' '}
          {t(
            "Data Nodes' embedded OpenSearch state cannot be confirmed while {count, plural, one{# Data Node is} other{# Data Nodes are}} unavailable.",
            { count: unavailableDataNodeCount },
          )}
        </p>
      );
    case 'up-to-date':
      return (
        <p>
          <Icon name="check_circle" bsStyle="success" />{' '}
          {t("Data Nodes' embedded OpenSearch is up to date{version}", {
            version: currentOpenSearchVersion ? <b>{` (${currentOpenSearchVersion}).`}</b> : '.',
          })}
        </p>
      );
    case 'outdated':
      return (
        <p>
          <Icon name="warning" bsStyle="warning" /> {t("Data Nodes' embedded OpenSearch is not up to date.")}
        </p>
      );
    default:
      return assertUnreachable(status, 'Unknown OpenSearch upgrade status');
  }
};

const UpgradeStatusAlert = ({ currentOpenSearchVersion, status, unavailableDataNodeCount }: Props) => (
  <Alert bsStyle={ALERT_STYLE[status]} noIcon>
    <p>
      <Icon name="check_circle" bsStyle="success" /> {translate('All your Data Nodes are up to date.')}
    </p>
    <OpenSearchStatusLine
      currentOpenSearchVersion={currentOpenSearchVersion}
      status={status}
      unavailableDataNodeCount={unavailableDataNodeCount}
    />
  </Alert>
);

export default UpgradeStatusAlert;
