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

import moment from 'moment';
import 'moment-duration-format';
import 'moment-precise-range-plugin';

import type { AbsoluteTimeRange, KeywordTimeRange, RelativeTimeRange, TimeRange } from 'views/logic/queries/Query';
import { isTypeRelativeWithStartOnly } from 'views/typeGuards/timeRange';
import { translate } from 'i18n/translate';
import type { EffectiveTimeRange } from 'components/events/EventsHistogram';

const SPAN_UNIT_KEYS = [
  ['years', '{count, plural, one{# year} other{# years}}'],
  ['months', '{count, plural, one{# month} other{# months}}'],
  ['days', '{count, plural, one{# day} other{# days}}'],
  ['hours', '{count, plural, one{# hour} other{# hours}}'],
  ['minutes', '{count, plural, one{# minute} other{# minutes}}'],
  ['seconds', '{count, plural, one{# second} other{# seconds}}'],
] as const;

export const readableRange = (
  timerange: TimeRange,
  fieldName: 'range' | 'from' | 'to',
  placeholder = translate('All Time'),
) => {
  const rangeAsSeconds = timerange?.[fieldName];

  if (!rangeAsSeconds) {
    return placeholder;
  }

  const span = moment.preciseDiff(moment(), moment().subtract(rangeAsSeconds, 'seconds'), true);
  const parts = SPAN_UNIT_KEYS.filter(([unit]) => span[unit])
    .slice(0, 2)
    .map(([unit, key]) => translate(key, { count: span[unit] }));

  return translate('{span} ago', { span: parts.join(' ') });
};

const relativeTimeRangeToString = (timerange: RelativeTimeRange): string => {
  if (isTypeRelativeWithStartOnly(timerange)) {
    if (timerange.range === 0) {
      return translate('All Time');
    }

    return `${readableRange(timerange, 'range')} - ${translate('Now')}`;
  }

  return `${readableRange(timerange, 'from')} - ${readableRange(timerange, 'to', translate('Now'))}`;
};

const absoluteTimeRangeToString = (
  timerange: AbsoluteTimeRange,
  localizer = (dateTime: string) => dateTime,
): string => {
  const { from, to } = timerange;

  return `${localizer(from)} - ${localizer(to)}`;
};

const keywordTimeRangeToString = (timerange: KeywordTimeRange): string => timerange.keyword;

const TimeRangeToString = (
  timerange?: TimeRange | EffectiveTimeRange,
  localizer?: (dateTime: string) => string,
): string => {
  const { type } = timerange || {};

  switch (type) {
    case 'relative':
      return relativeTimeRangeToString(timerange as RelativeTimeRange);
    case 'absolute':
      return absoluteTimeRangeToString(timerange as AbsoluteTimeRange, localizer);
    case 'keyword':
      return keywordTimeRangeToString(timerange as KeywordTimeRange);

    default: {
      return '';
    }
  }
};

export default TimeRangeToString;
