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
import moment from 'moment';

import { translate } from 'i18n/translate';

const Meter = ({ meter }) => {
  const value = <span>{numeral(meter.total).format('0,0')} ops</span>;

  if (meter.total > 0) {
    return (
      <span>
        {value}{' '}
        <span title={`${meter.time_seconds}s`}>(took {moment.duration(meter.time_seconds, 'seconds').humanize()})</span>
      </span>
    );
  }

  return value;
};

type Props = {
  title: string;
  shardMeter: any;
};

const ShardMeter = ({ shardMeter, title }: Props) => (
  <span>
    <h3 style={{ display: 'inline' }}>{title}</h3>
    <dl>
      <dt>{translate('Index:')}</dt>
      <dd>
        <Meter meter={shardMeter.index} />
      </dd>

      <dt>{translate('Flush:')}</dt>
      <dd>
        <Meter meter={shardMeter.flush} />
      </dd>

      <dt>{translate('Merge:')}</dt>
      <dd>
        <Meter meter={shardMeter.merge} />
      </dd>

      <dt>{translate('Query:')}</dt>
      <dd>
        <Meter meter={shardMeter.search_query} />
      </dd>

      <dt>{translate('Fetch:')}</dt>
      <dd>
        <Meter meter={shardMeter.search_fetch} />
      </dd>

      <dt>{translate('Get:')}</dt>
      <dd>
        <Meter meter={shardMeter.get} />
      </dd>

      <dt>{translate('Refresh:')}</dt>
      <dd>
        <Meter meter={shardMeter.refresh} />
      </dd>
    </dl>
  </span>
);

export default ShardMeter;
