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
import numeral from 'numeral';

import type { HistogramMetric } from 'types/metrics';
import { translate } from 'i18n/translate';

type Props = {
  metric: HistogramMetric;
};
const HistogramDetails = ({ metric: { metric: histogram } }: Props) => (
  <dl className="metric-def metric-histogram">
    <dt>{translate('95th percentile:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time['95th_percentile']).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('98th percentile:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time['98th_percentile']).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('99th percentile:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time['99th_percentile']).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('Standard deviation:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time.std_dev).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('Mean:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time.mean).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('Minimum:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time.min).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('Maximum:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.time.max).format('0,0.[00]')}</span>
    </dd>
    <dt>{translate('Count:')}</dt>
    <dd>
      <span className="number-format">{numeral(histogram.count).format('0,0')}</span>
    </dd>
  </dl>
);

export default HistogramDetails;
