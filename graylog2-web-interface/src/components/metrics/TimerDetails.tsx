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

import type { TimerMetric } from 'types/metrics';
import { translate } from 'i18n/translate';

type Props = {
  metric: TimerMetric;
};
const TimerDetails = ({
  metric: {
    metric: { time: timing },
  },
}: Props) => (
  <dl className="metric-def metric-timer">
    <dt>{translate('95th percentile:')}</dt>
    <dd>
      <span>{numeral(timing['95th_percentile']).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('98th percentile:')}</dt>
    <dd>
      <span>{numeral(timing['98th_percentile']).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('99th percentile:')}</dt>
    <dd>
      <span>{numeral(timing['99th_percentile']).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('Standard deviation:')}</dt>
    <dd>
      <span>{numeral(timing.std_dev).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('Mean:')}</dt>
    <dd>
      <span>{numeral(timing.mean).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('Minimum:')}</dt>
    <dd>
      <span>{numeral(timing.min).format('0,0.[00]')}</span>&#956;s
    </dd>

    <dt>{translate('Maximum:')}</dt>
    <dd>
      <span>{numeral(timing.max).format('0,0.[00]')}</span>&#956;s
    </dd>
  </dl>
);

export default TimerDetails;
