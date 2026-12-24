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
import type Pivot from 'views/logic/aggregationbuilder/Pivot';
import type { ColLeaf, Leaf, Key, Rows } from 'views/logic/searchtypes/pivot/PivotHandler';
import type { DateTime, DateTimeFormats } from 'util/DateTime';
import { isValidDate } from 'util/DateTime';

type TimeFormatter = (time: DateTime, format?: DateTimeFormats) => string;
export type KeyMapper = (key: Key, field: string) => Key;

// OpenSearch/ES can return `key_as_string` as "<format><epoch millis>" when it
// cannot apply the requested date format -- observed on the dev OpenSearch 2.19
// with Graylog's custom "date_time" format, where even known formats fall back
// to this shape. Neither the backend nor Plotly nor moment can parse such a
// string, so timeline widgets receive unusable x values. Recognise Graylog's
// own format name in the fallback and read the epoch out of it.
const DATE_TIME_FALLBACK_KEY = /^date_time(\d{10,})$/;

const asEpochMillis = (value: Key): number | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const fallback = DATE_TIME_FALLBACK_KEY.exec(value);

  return fallback ? Number(fallback[1]) : undefined;
};

const transformKey = (key: Key, indices: Array<number>, formatTimestamp: TimeFormatter) => {
  if (indices.length === 0) {
    return key;
  }

  const newKey: Key = key.slice();

  indices.forEach((idx) => {
    if (newKey[idx]) {
      const value = newKey[idx];
      const epoch = asEpochMillis(value);

      if (epoch !== undefined) {
        newKey[idx] = formatTimestamp(epoch, 'internal');
      } else if (isValidDate(value)) {
        newKey[idx] = formatTimestamp(newKey[idx], 'internal');
      }
    }
  });

  return newKey;
};

const findIndices = <T>(ary: Array<T>, predicate: (value: T) => boolean): Array<number> =>
  ary
    .map((value, idx) => ({ value, idx }))
    .filter(({ value }) => predicate(value))
    .map(({ idx }) => idx);

export default (
  rowPivots: Array<Pivot>,
  columnPivots: Array<Pivot>,
  formatTime: TimeFormatter,
): ((rows: Rows) => Rows) =>
  (result = []) => {
    const rowIndices = findIndices(rowPivots, (pivot) => pivot.type === 'time');
    const columnIndices = findIndices(columnPivots, (pivot) => pivot.type === 'time');

    if (rowIndices.length === 0 && columnIndices.length === 0) {
      return result;
    }

    return result.map((row) => {
      if (row.source !== 'leaf') {
        return row;
      }

      const newRow: Leaf = { ...row };

      newRow.key = transformKey(row.key, rowIndices, formatTime);

      if (columnIndices.length > 0) {
        newRow.values = row.values.map((values) => {
          if (values.source !== 'col-leaf') {
            return values;
          }

          const newValues: ColLeaf = { ...values };

          newValues.key = transformKey(values.key, columnIndices, formatTime);

          return newValues;
        });
      }

      return newRow;
    });
  };
