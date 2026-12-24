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
import flatMap from 'lodash/flatMap';
import compact from 'lodash/compact';
import type { LayoutAxis } from 'plotly.js';

import useMapKeys from 'views/components/visualizations/useMapKeys';
import type AggregationWidgetConfig from 'views/logic/aggregationbuilder/AggregationWidgetConfig';
import type { ChartDefinition } from 'views/components/visualizations/ChartData';
import { humanSeparator } from 'views/Constants';
import { splitCompositeKey } from 'views/logic/compositeKey';
import { getXTicks } from 'components/common/Graph/trafficGraphLayout';
import useTranslation from 'i18n/useTranslation';

// The axis type follows the pivot type. Left unset, Plotly guesses it from the values,
// e.g. a number line for ports, which squeezes the bars into hairlines.
const useXAxisTicksAndType = (
  config: AggregationWidgetConfig,
  chartData: Array<ChartDefinition>,
): Partial<LayoutAxis> => {
  const mapKeys = useMapKeys();
  const { intl } = useTranslation();

  if (config.isTimeline) {
    // Plotly auto-formats a date axis with strftime, which is English-only, so a
    // timeline widget rendered "Dec 17 2026" in a translated UI. This is the
    // single place that decides "this axis is a date", so localising here covers
    // every timeline widget rather than each chart that renders one.
    const xs = compact(flatMap(chartData, 'x'));

    // Also for a single value: getXTicks places one localized tick on it. An axis
    // without data gets its ticks from the visible range in XYPlot instead.
    if (xs.length > 0) {
      return {
        type: 'date',
        ...getXTicks([], { from: String(xs[0]), to: String(xs[xs.length - 1]) }, intl.locale),
      };
    }

    return { type: 'date' };
  }
  const tickvals = compact(flatMap(chartData, 'x'));
  const rowPivotFields = config?.rowPivots?.flatMap((pivot) => pivot.fields) ?? [];

  return {
    tickvals,
    ticktext: tickvals.map((label) =>
      splitCompositeKey(label)
        .map((l, i) => mapKeys(l, rowPivotFields[i]))
        .join(humanSeparator),
    ),
    type: 'category',
  };
};

export default useXAxisTicksAndType;
