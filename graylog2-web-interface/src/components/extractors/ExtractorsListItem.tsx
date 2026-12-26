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
import React, { useState } from 'react';
import numeral from 'numeral';
import { useQueryClient } from '@tanstack/react-query';

import { ConfirmDialog, LinkContainer } from 'components/common';
import { Button, Row, Col, Well } from 'components/bootstrap';
import EntityListItem from 'components/common/EntityListItem';
import ExtractorUtils from 'util/ExtractorUtils';
import Routes from 'routing/Routes';
import { EXTRACTORS_QUERY_KEY, deleteExtractor } from 'hooks/useExtractors';
import { translate } from 'i18n/translate';

type TimingMetricsProps = {
  timing: any;
};

const TimingMetrics = ({ timing }: TimingMetricsProps) => (
  <dl className="metric-def metric-timer">
    <dt>{translate('95th percentile:')}</dt>
    <dd>{numeral(timing['95th_percentile']).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('98th percentile:')}</dt>
    <dd>{numeral(timing['98th_percentile']).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('99th percentile:')}</dt>
    <dd>{numeral(timing['99th_percentile']).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('Standard deviation:')}</dt>
    <dd>{numeral(timing.std_dev).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('Mean:')}</dt>
    <dd>{numeral(timing.mean).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('Minimum:')}</dt>
    <dd>{numeral(timing.min).format('0,0.[00]')}&#956;s</dd>

    <dt>{translate('Maximum:')}</dt>
    <dd>{numeral(timing.max).format('0,0.[00]')}&#956;s</dd>
  </dl>
);

type MetricsProps = {
  metrics: any;
};

const Metrics = ({ metrics }: MetricsProps) => {
  let totalRate;

  if (metrics.total.rate) {
    totalRate = (
      <div className="meter" style={{ marginBottom: 10 }}>
        {translate('Total {total} invocations since boot, averages: {one_minute}, {five_minute}, {fifteen_minute}.', {
          total: numeral(metrics.total.rate.total).format('0,0'),
          one_minute: numeral(metrics.total.rate.one_minute).format('0,0.[00]'),
          five_minute: numeral(metrics.total.rate.five_minute).format('0,0.[00]'),
          fifteen_minute: numeral(metrics.total.rate.fifteen_minute).format('0,0.[00]'),
        })}
      </div>
    );
  }

  const conditionCounts = (
    <div className="meter" style={{ marginBottom: 10 }}>
      {translate('{hits} hits, {misses} misses', {
        hits: metrics.condition_hits,
        misses: metrics.condition_misses,
      })}
    </div>
  );

  let totalTime;

  if (metrics.total.time) {
    totalTime = <TimingMetrics timing={metrics.total.time} />;
  } else {
    totalTime = 'No message passed through here yet.';
  }

  let conditionTime;

  if (metrics.condition.time) {
    conditionTime = <TimingMetrics timing={metrics.condition.time} />;
  } else {
    conditionTime = 'No message passed through here yet.';
  }

  let executionTime;

  if (metrics.execution.time) {
    executionTime = <TimingMetrics timing={metrics.execution.time} />;
  } else {
    executionTime = 'No message passed through here yet.';
  }

  let convertersTime;

  if (metrics.converters.time) {
    convertersTime = <TimingMetrics timing={metrics.converters.time} />;
  } else {
    convertersTime = 'No message passed through here yet.';
  }

  return (
    <div>
      {totalRate}
      {conditionCounts}
      <Row>
        <Col md={6}>
          <h4 style={{ display: 'inline' }}>{translate('Total time')}</h4>
          <br />
          {totalTime}
        </Col>
        <Col md={6}>
          <h4 style={{ display: 'inline' }}>{translate('Condition time')}</h4>
          <br />
          {conditionTime}
        </Col>
        <Col md={6}>
          <h4 style={{ display: 'inline' }}>{translate('Execution time')}</h4>
          <br />
          {executionTime}
        </Col>
        <Col md={6}>
          <h4 style={{ display: 'inline' }}>{translate('Converter time')}</h4>
          <br />
          {convertersTime}
        </Col>
      </Row>
    </div>
  );
};

type ExtractorsListItemProps = {
  extractor: any;
  inputId: string;
  nodeId: string;
};

const ExtractorsListItem = ({ extractor, inputId, nodeId }: ExtractorsListItemProps) => {
  const [showDetails, setShowDetails] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();

  const _toggleDetails = () => setShowDetails((prev) => !prev);

  const _deleteExtractor = () =>
    deleteExtractor(inputId, extractor).then(() => queryClient.invalidateQueries({ queryKey: EXTRACTORS_QUERY_KEY }));

  const _formatExtractorSubtitle = () => (
    <span>
      {translate(
        extractor.cursor_strategy === 'cut'
          ? 'Trying to extract data from {source} into {target}, not leaving the original intact.'
          : 'Trying to extract data from {source} into {target}, leaving the original intact.',
        { source: <em>{extractor.source_field}</em>, target: <em>{extractor.target_field}</em> },
      )}
    </span>
  );

  const _formatCondition = () => {
    if (extractor.condition_type === 'none') {
      return <div />;
    }

    return (
      <div className="configuration-section">
        <h4>{translate('Condition')}</h4>
        <ul>
          <li>
            {translate('Will only attempt to run if the message {condition} {value}.', {
              condition:
                extractor.condition_type === 'string'
                  ? translate('includes the string')
                  : translate('matches the regular expression'),
              value: <em>{extractor.condition_value}</em>,
            })}
          </li>
        </ul>
      </div>
    );
  };

  const _formatActions = () => [
    <Button key={`extractor-details-${extractor.id}`} bsStyle="info" onClick={_toggleDetails}>
      {translate('Details')}
    </Button>,
    <LinkContainer
      key={`edit-extractor-${extractor.id}`}
      to={Routes.edit_input_extractor(nodeId, inputId, extractor.id)}>
      <Button>{translate('Edit')}</Button>
    </LinkContainer>,
    <Button key="delete-extractor-" bsStyle="danger" onClick={() => setShowDeleteDialog(true)}>
      {translate('Delete')}
    </Button>,
  ];

  const _formatOptions = (options: { [key: string]: unknown }) => {
    const attributes = Object.keys(options);

    return attributes.map((attribute) => (
      <li key={`${attribute}-${extractor.id}`}>
        {attribute}: {options[attribute] as React.ReactNode}
      </li>
    ));
  };

  const _formatConfiguration = (extractorConfig: { [key: string]: unknown }) => {
    let formattedOptions: React.ReactElement | Array<React.ReactElement> = _formatOptions(extractorConfig);

    if ((formattedOptions as Array<React.ReactElement>).length === 0) {
      formattedOptions = <li>{translate('No configuration options')}</li>;
    }

    return (
      <div className="configuration-section">
        <h4>{translate('Configuration')}</h4>
        <ul>{formattedOptions}</ul>
      </div>
    );
  };

  const _formatConverter = (key: string, converter: { type: string; config?: { [key: string]: unknown } }) => (
    <li key={`converter-${key}`}>
      {converter.type}
      {converter.config && <ul>{_formatOptions(converter.config)}</ul>}
    </li>
  );

  const _formatConverters = (converters: { [key: string]: { type: string; config?: { [key: string]: unknown } } }) => {
    const converterKeys = Object.keys(converters);
    const formattedConverters = converterKeys.map((converterKey) =>
      _formatConverter(converterKey, converters[converterKey]),
    );

    if (formattedConverters.length === 0) {
      return <div />;
    }

    return (
      <div className="configuration-section">
        <h4>{translate('Converters')}</h4>
        <ul>{formattedConverters}</ul>
      </div>
    );
  };

  const _formatDetails = () => (
    <div>
      <Col md={8}>
        <Well bsSize="small" className="configuration-well">
          {_formatCondition()}
          {_formatConfiguration(extractor.extractor_config)}
          {_formatConverters(extractor.converters)}
        </Well>
      </Col>
      <Col md={4}>
        <div className="graylog-input-metrics">
          <h3>{translate('Metrics')}</h3>
          <Metrics metrics={extractor.metrics} />
        </div>
      </Col>
    </div>
  );

  return (
    <>
      {showDeleteDialog && (
        <ConfirmDialog
          title={translate('Delete Extractor')}
          show
          onConfirm={async () => {
            await _deleteExtractor();
            setShowDeleteDialog(false);
          }}
          onCancel={() => setShowDeleteDialog(false)}>
          {translate('Really remove extractor "{title}"?', { title: extractor.title })}
        </ConfirmDialog>
      )}
      <EntityListItem
        key={`entry-list-${extractor.id}`}
        title={extractor.title}
        titleSuffix={ExtractorUtils.getReadableExtractorTypeName(extractor.type)}
        description={_formatExtractorSubtitle()}
        actions={_formatActions()}
        contentRow={showDetails ? _formatDetails() : null}
      />
    </>
  );
};

export default ExtractorsListItem;
