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
import numeral from 'numeral';
import moment from 'moment';
import 'moment-duration-format';
import styled from 'styled-components';
import { useQuery } from '@tanstack/react-query';

import { ClusterJournal } from '@graylog/server-api';

import { Link, Spinner, RelativeTime } from 'components/common';
import { Row, Col, Alert } from 'components/bootstrap';
import ProgressBar, { Bar } from 'components/common/ProgressBar';
import MetricsExtractor from 'logic/metrics/MetricsExtractor';
import NumberUtils from 'util/NumberUtils';
import Routes from 'routing/Routes';
import { defaultOnError } from 'util/conditional/onError';
import { useNodeMetrics } from 'hooks/useMetrics';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

const JournalUsageProgressBar = styled(ProgressBar)`
  margin-bottom: 5px;
  margin-top: 10px;

  ${Bar} {
    min-width: 3em;
  }
`;

type Props = {
  nodeId: string;
};
const metricNames = {
  append: 'org.graylog2.journal.append.1-sec-rate',
  read: 'org.graylog2.journal.read.1-sec-rate',
  segments: 'org.graylog2.journal.segments',
  entriesUncommitted: 'org.graylog2.journal.entries-uncommitted',
  utilizationRatio: 'org.graylog2.journal.utilization-ratio',
  oldestSegment: 'org.graylog2.journal.oldest-segment',
};

const metricValues = Object.values(metricNames);

const fetchJournalInfo = (nodeId: string) =>
  defaultOnError(ClusterJournal.get(nodeId), translate('Could not get journal information'));

const JournalDetails = ({ nodeId }: Props) => {
  const { t } = useTranslation();
  const { data: journalInformation } = useQuery({
    queryKey: ['journal', 'info', nodeId],
    queryFn: () => fetchJournalInfo(nodeId),
  });

  const { data: nodeMetrics, isLoading: metricsLoading } = useNodeMetrics(nodeId, metricValues);

  const _isLoading = metricsLoading || !journalInformation;

  if (_isLoading) {
    return <Spinner text={t('Loading journal metrics...')} />;
  }

  if (!journalInformation.enabled) {
    return <Alert bsStyle="warning">{t('The disk journal is disabled on this node.')}</Alert>;
  }

  const metrics = journalInformation.enabled ? MetricsExtractor.getValuesForNode(nodeMetrics, metricNames) : {};

  if (Object.keys(metrics).length === 0) {
    return <Alert bsStyle="warning">{t('Journal metrics unavailable.')}</Alert>;
  }

  const oldestSegment = moment(metrics.oldestSegment);
  let overcommittedWarning;

  if (metrics.utilizationRatio >= 1) {
    overcommittedWarning = (
      <span>
        <strong>{t('Warning!')}</strong>{' '}
        {t('The journal utilization is exceeding the maximum size defined. {link} for more information.', {
          link: <Link to={Routes.SYSTEM.OVERVIEW}>{t('Click here')}</Link>,
        })}
        <br />
      </span>
    );
  }

  return (
    <Row className="row-sm">
      <Col md={6}>
        <h3>{t('Configuration')}</h3>
        <dl className="system-journal">
          <dt>{t('Path:')}</dt>
          <dd>{journalInformation.journal_config.directory}</dd>
          <dt>{t('Earliest entry:')}</dt>
          <dd>
            <RelativeTime dateTime={oldestSegment} />
          </dd>
          <dt>{t('Maximum size:')}</dt>
          <dd>{NumberUtils.formatBytes(journalInformation.journal_config.max_size)}</dd>
          <dt>{t('Maximum age:')}</dt>
          <dd>{moment.duration(journalInformation.journal_config.max_age).format('d [days] h [hours] m [minutes]')}</dd>
          <dt>{t('Flush policy:')}</dt>
          <dd>
            Every {numeral(journalInformation.journal_config.flush_interval).format('0,0')} messages or{' '}
            {moment.duration(journalInformation.journal_config.flush_age).format('h [hours] m [minutes] s [seconds]')}
          </dd>
        </dl>
      </Col>
      <Col md={6}>
        <h3>{t('Utilization')}</h3>
        <JournalUsageProgressBar
          bars={[
            {
              value: metrics.utilizationRatio * 100,
              label: NumberUtils.formatPercentage(metrics.utilizationRatio),
            },
          ]}
        />
        {overcommittedWarning}
        <strong>{numeral(metrics.entriesUncommitted).format('0,0')} unprocessed messages</strong> {t('are currently in the journal, in')} {metrics.segments} {t('segments.')}
        <br />
        <strong>{numeral(metrics.append).format('0,0')} messages</strong> {t('have been appended in the last second,')}{' '}
        <strong>{numeral(metrics.read).format('0,0')} messages</strong> {t('have been read in the last second.')}
      </Col>
    </Row>
  );
};

export default JournalDetails;
