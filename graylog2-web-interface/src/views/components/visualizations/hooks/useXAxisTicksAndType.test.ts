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
import { renderHook } from 'wrappedTestingLibrary/hooks';

import AggregationWidgetConfig from 'views/logic/aggregationbuilder/AggregationWidgetConfig';
import Pivot from 'views/logic/aggregationbuilder/Pivot';
import Series from 'views/logic/aggregationbuilder/Series';
import useXAxisTicksAndType from 'views/components/visualizations/hooks/useXAxisTicksAndType';

const configFor = (rowPivot: Pivot) =>
  AggregationWidgetConfig.builder()
    .visualization('bar')
    .rowPivots([rowPivot])
    .series([Series.forFunction('count()')])
    .build();

describe('useXAxisTicksAndType', () => {
  it('uses a category axis for values of a numeric field', () => {
    const chartData = [
      { type: 'bar', name: 'count()', originalName: 'count()', x: ['3389', '22', '62871'], y: [1050, 6, 1] },
    ];
    const { result } = renderHook(() => useXAxisTicksAndType(configFor(Pivot.createValues(['dst_port'])), chartData));

    expect(result.current).toEqual({
      type: 'category',
      tickvals: ['3389', '22', '62871'],
      ticktext: ['3389', '22', '62871'],
    });
  });

  it('uses a date axis with a localized tick even for a single-bucket timeline', () => {
    const chartData = [
      { type: 'bar', name: 'count()', originalName: 'count()', x: ['2026-11-27T09:00:00.000Z'], y: [5] },
    ];
    const { result } = renderHook(() =>
      useXAxisTicksAndType(configFor(Pivot.create(['timestamp'], 'time')), chartData),
    );

    // A bare { type: 'date' } would leave Plotly's English-only auto-formatting in
    // charge; even one value gets a tick computed with moment.
    expect(result.current).toEqual({
      type: 'date',
      tickvals: ['2026-11-27T09:00:00.000Z'],
      ticktext: ['Nov 27, 2026 9:00 AM'],
    });
  });

  it('localises ticks when the x values are epoch milliseconds, as ES pivot keys arrive', () => {
    // The backend sends date_histogram keys as epoch milliseconds (JSON numbers),
    // so chart x values can be numeric strings like "1798058700000". moment cannot
    // parse that form as a string, which used to empty the ticks and fall back to
    // Plotly's English auto-formatting.
    const chartData = [
      {
        type: 'bar',
        name: 'count()',
        originalName: 'count()',
        x: ['1798058700000', '1798058760000', '1798058820000'],
        y: [1, 2, 1],
      },
    ];
    const { result } = renderHook(() =>
      useXAxisTicksAndType(configFor(Pivot.create(['timestamp'], 'time')), chartData),
    );

    const { tickvals } = result.current as { tickvals: Array<string>; ticktext: Array<string> };

    expect(result.current.type).toBe('date');
    // The epoch strings parsed to real times -- empty tickvals would mean moment
    // choked and Plotly fell back to its English auto-formatting.
    expect(tickvals).toContain('2026-12-23T20:45:00.000Z');
    expect(tickvals.length).toBeGreaterThanOrEqual(3);
  });
});
