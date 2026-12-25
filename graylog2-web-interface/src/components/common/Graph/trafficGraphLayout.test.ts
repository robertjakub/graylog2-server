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
import { canZoomIn, getTrafficLimitLabel, getXTicks, getYAxis, getZoomedYAxis } from './trafficGraphLayout';

const GiB = 1024 ** 3;

describe('trafficGraphLayout', () => {
  describe('getYAxis', () => {
    it('ends at the highest tick without a traffic limit', () => {
      expect(getYAxis([1024, 2048, 4096]).range).toEqual([0, 4096]);
    });

    it('leaves room above the traffic limit, so its line is not cut off at the top of the graph', () => {
      const { range, tickvals } = getYAxis([19 * GiB], 100 * GiB);

      expect(tickvals[tickvals.length - 1]).toBe(100 * GiB);
      expect(range[0]).toBe(0);
      expect(range[1]).toBeCloseTo(105 * GiB);
    });
  });

  describe('getZoomedYAxis', () => {
    it('only covers the traffic', () => {
      expect(getZoomedYAxis([19 * GiB]).range).toEqual([0, 20 * GiB]);
    });
  });

  describe('canZoomIn', () => {
    it('is possible when the zoomed y-axis ends below the traffic limit', () => {
      expect(canZoomIn(getZoomedYAxis([19 * GiB]), 100 * GiB)).toBe(true);
      expect(canZoomIn(getZoomedYAxis([95 * GiB]), 100 * GiB)).toBe(true);
    });

    it('is not possible when the zoomed y-axis reaches the traffic limit, although the traffic stays below it', () => {
      // 98 GiB rounds up to a zoomed y-axis ending at 100 GiB
      expect(canZoomIn(getZoomedYAxis([98 * GiB]), 100 * GiB)).toBe(false);
      // 4.2 GiB rounds up to 5 GiB, above the limit of about 4.66 GiB
      expect(canZoomIn(getZoomedYAxis([4.2 * GiB]), 5_000_000_000)).toBe(false);
      // 11 GiB rounds up to 15 GiB
      expect(canZoomIn(getZoomedYAxis([11 * GiB]), 14 * GiB)).toBe(false);
    });

    it('is not possible without traffic', () => {
      expect(canZoomIn(getZoomedYAxis([0, 0]), 100 * GiB)).toBe(false);
      expect(canZoomIn(getZoomedYAxis([]), 100 * GiB)).toBe(false);
    });

    it('is not possible when the traffic exceeds the traffic limit', () => {
      expect(canZoomIn(getZoomedYAxis([130 * GiB]), 100 * GiB)).toBe(false);
    });
  });

  describe('getTrafficLimitLabel', () => {
    it('includes the traffic limit in a readable unit', () => {
      expect(getTrafficLimitLabel(100 * GiB)).toBe('Licensed traffic limit: 100.0 GiB');
      expect(getTrafficLimitLabel(5_000_000_000)).toBe('Licensed traffic limit: 4.7 GiB');
    });
  });
});

describe('getXTicks', () => {
  const daily = ['2026-04-07T00:00:00.000Z', '2026-04-08T00:00:00.000Z', '2026-04-09T00:00:00.000Z'];

  it('returns no ticks for empty traffic', () => {
    expect(getXTicks([])).toEqual({ tickvals: [], ticktext: [] });
  });

  it('produces one tick per day for a short range', () => {
    const { tickvals, ticktext } = getXTicks(daily);

    expect(tickvals).toHaveLength(3);
    expect(ticktext).toHaveLength(3);
  });

  it('labels ticks with the given locale rather than English strftime output', () => {
    const english = getXTicks(daily, undefined, 'en-US');
    const polish = getXTicks(daily, undefined, 'pl-PL');

    expect(english.ticktext).not.toEqual(polish.ticktext);
    expect(polish.ticktext.every((label) => label !== '')).toBe(true);
  });

  it('widens the spacing between ticks as the visible range grows', () => {
    const short = getXTicks(daily, { from: daily[0], to: daily[2] });
    const long = getXTicks(daily, { from: '2026-01-01T00:00:00.000Z', to: '2026-12-31T00:00:00.000Z' });

    const spacingDays = (ticks) => (new Date(ticks[1]).getTime() - new Date(ticks[0]).getTime()) / 86_400_000;

    expect(spacingDays(long.tickvals)).toBeGreaterThan(spacingDays(short.tickvals));
    // A full year at a 30-day step must not produce hundreds of overlapping labels.
    expect(long.tickvals.length).toBeLessThanOrEqual(20);
  });

  it('falls back to the raw keys when the range is unusable', () => {
    const { tickvals } = getXTicks(daily, { from: daily[2], to: daily[0] });

    expect(tickvals).toEqual(daily);
  });

  describe('getXTicks on a sub-day range', () => {
    it('generates time ticks instead of a day boundary outside the range', () => {
      const { tickvals, ticktext } = getXTicks([], {
        from: '2026-12-23T20:23:00.000Z',
        to: '2026-12-23T20:28:00.000Z',
      });

      expect(tickvals.length).toBeGreaterThanOrEqual(4);
      // Two-line labels like Plotly's default (time over date), with the time in
      // whatever LTS the locale defines (en: "8:23:00 PM", pl: "20:23:00").
      // The separator is `<br>` — Plotly collapses `\n` ticktext into a space.
      expect(ticktext.every((text) => /^\d{1,2}:\d{2}:\d{2}( [AP]M)?<br>.+/.test(text))).toBe(true);
      expect(tickvals[0]).toBe('2026-12-23T20:23:00.000Z');
    });

    it('renders the date line localized, not as English strftime', () => {
      const { ticktext } = getXTicks(
        [],
        {
          from: '2026-12-23T20:23:00.000Z',
          to: '2026-12-23T20:28:00.000Z',
        },
        'pl-PL',
      );

      // The point of the whole exercise: "23 gru 2026", never "Dec 23, 2026".
      expect(ticktext.every((text) => text.includes('<br>23 gru 2026'))).toBe(true);
      expect(ticktext.every((text) => !text.includes('Dec'))).toBe(true);
    });

    it('keeps the date line correct when the range crosses midnight', () => {
      const { ticktext } = getXTicks(
        [],
        {
          from: '2026-12-23T22:23:00.000Z',
          to: '2026-12-24T02:28:00.000Z',
        },
        'pl-PL',
      );

      expect(ticktext.some((text) => text.includes('<br>23 gru 2026'))).toBe(true);
      expect(ticktext.some((text) => text.includes('<br>24 gru 2026'))).toBe(true);
    });

    it('parses epoch-millisecond keys, which moment cannot read as strings', () => {
      // ES pivot keys arrive as epoch milliseconds; moment.utc('1798058700000')
      // is invalid (not RFC2822/ISO), which used to empty the tick list and
      // leave Plotly's English auto-formatting in charge.
      const from = '1798058700000'; // 2026-12-23T20:45:00.000Z
      const to = '1798059000000'; // 2026-12-23T20:50:00.000Z
      const { tickvals, ticktext } = getXTicks([], { from, to }, 'pl-PL');

      expect(tickvals.length).toBeGreaterThanOrEqual(4);
      expect(ticktext.some((text) => text.includes('20:4'))).toBe(true);
      expect(ticktext.every((text) => !text.includes('Dec'))).toBe(true);
    });

    it('places a single tick on the value for a single-bucket range', () => {
      const { tickvals, ticktext } = getXTicks(
        [],
        {
          from: '2026-12-23T20:27:00.000Z',
          to: '2026-12-23T20:27:00.000Z',
        },
        'pl-PL',
      );

      expect(tickvals).toEqual(['2026-12-23T20:27:00.000Z']);
      expect(ticktext[0]).toContain('20:27');
    });
  });
});
