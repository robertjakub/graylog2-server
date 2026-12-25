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

import { getFormatSettingsByData } from 'views/components/visualizations/utils/chartLayoutGenerators';
import formatValueWithUnitLabel from 'views/components/visualizations/utils/formatValueWithUnitLabel';
import { getPrettifiedValue } from 'views/components/visualizations/utils/unitConverters';

export type YAxisLayout = {
  range: [number, number];
  tickvals: Array<number>;
  ticktext: Array<string>;
};

const GRAPH_HEIGHT = 200;
// The traffic limit legend below the graph takes about this much height, which is added to keep the plot area size.
const TRAFFIC_LIMIT_LEGEND_HEIGHT = 30;
// The y-axis range usually ends exactly at the traffic limit, which cuts off the upper half of its line.
const TRAFFIC_LIMIT_HEADROOM = 0.05;

const getBinarySizeYAxis = (values: Array<number>) => getFormatSettingsByData('binary_size', values) as YAxisLayout;

export const getYAxis = (traffic: Array<number>, trafficLimit?: number): YAxisLayout => {
  if (!trafficLimit) {
    return getBinarySizeYAxis(traffic);
  }

  const yAxis = getBinarySizeYAxis([...traffic, trafficLimit]);
  const [rangeMin, rangeMax] = yAxis.range;

  return { ...yAxis, range: [rangeMin, rangeMax * (1 + TRAFFIC_LIMIT_HEADROOM)] };
};

export const getZoomedYAxis = (traffic: Array<number>): YAxisLayout => getBinarySizeYAxis(traffic);

// The zoomed y-axis ends at a rounded-up tick, which can reach the traffic limit even when the traffic stays below it.
export const canZoomIn = (zoomedYAxis: YAxisLayout, trafficLimit?: number): boolean => {
  if (!trafficLimit) {
    return false;
  }

  const [, zoomedRangeMax] = zoomedYAxis.range;

  return zoomedRangeMax > 0 && zoomedRangeMax < trafficLimit;
};

// Includes the value, so the legend still makes sense when zoomed in, with the traffic limit line out of view.
export const getTrafficLimitLabel = (trafficLimit: number) => {
  const prettified = getPrettifiedValue(trafficLimit, { abbrev: 'b', unitType: 'binary_size' });

  return `Licensed traffic limit: ${formatValueWithUnitLabel(prettified.value, prettified.unit.abbrev)}`;
};

export const getGraphHeight = (trafficLimit?: number) =>
  trafficLimit ? GRAPH_HEIGHT + TRAFFIC_LIMIT_LEGEND_HEIGHT : GRAPH_HEIGHT;

export type XTicksLayout = {
  tickvals: Array<string>;
  ticktext: Array<string>;
};

// Plotly formats date axes through strftime, which is hard-coded to English — so a
// translated UI still showed "Apr 07" on the x-axis. `tickvals`/`ticktext` is the
// escape hatch: we compute the labels ourselves with moment, which already follows
// the UI language (see `i18n/momentLocale.ts`).
//
// `range` is the *visible* range, so the ticks are recomputed on zoom instead of
// being derived from the full data extent (which would leave a zoomed-in chart with
// no ticks at all).
const TICK_STEP_DAYS = (spanDays: number): number => {
  if (spanDays <= 8) return 1;
  if (spanDays <= 16) return 2;
  if (spanDays <= 40) return 7;
  if (spanDays <= 100) return 14;
  if (spanDays <= 400) return 30;

  return 90;
};

// A sub-day range (e.g. a 5-minute search window) has no meaningful day-level tick:
// the day boundary usually falls outside the visible range, so Plotly falls back to
// its English-only automatic ticks. Below this span, generate time ticks instead.
const SUB_DAY_RANGE_MS = 2 * 24 * 60 * 60 * 1000;

// Aim for roughly six ticks whatever the window width.
const TIME_TICK_TARGET_COUNT = 6;

const TIME_TICK_STEPS_SECONDS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400, 43200];

const getTimeTickStep = (spanMs: number): number => {
  const target = spanMs / TIME_TICK_TARGET_COUNT;

  return TIME_TICK_STEPS_SECONDS.find((step) => step * 1000 >= target) ?? TIME_TICK_STEPS_SECONDS.at(-1);
};

// Pivot keys can arrive as epoch milliseconds -- a number, or a numeric string
// like "1798053359171" -- instead of an ISO string. moment.utc() cannot parse
// the numeric-string form: it is not RFC2822/ISO and falls back to the
// unreliable js Date() and comes out invalid, which silently emptied every
// tick list and left Plotly's English-only auto-formatting in charge. Numbers
// are epoch milliseconds for moment, so convert before parsing.
const parseTime = (value: string | number) => {
  const numeric = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;

  return moment.utc(numeric);
};

const getSubDayXTicks = (from: string, to: string, language: string): XTicksLayout => {
  const start = parseTime(from);
  const end = parseTime(to);

  if (!start.isValid() || !end.isValid()) {
    return { tickvals: [], ticktext: [] };
  }

  // A single value (one bucket, say) gets one tick on the value itself.
  if (!end.isAfter(start)) {
    const single = start.clone().locale(language);

    return { tickvals: [start.toISOString()], ticktext: [single.format('lll')] };
  }

  const stepSeconds = getTimeTickStep(end.diff(start));
  const stepMinutes = stepSeconds / 60;
  const stepHours = stepSeconds / 3600;

  // Round the first tick up to a step boundary so ticks land on round clock values.
  const cursor = start.clone().startOf('minute');

  if (stepSeconds < 60) {
    cursor.seconds(Math.ceil(cursor.seconds() / stepSeconds) * stepSeconds);
  } else if (stepMinutes < 60) {
    cursor.minutes(Math.ceil(cursor.minutes() / stepMinutes) * stepMinutes);
    cursor.seconds(0);
  } else {
    cursor.hours(Math.ceil(cursor.hours() / stepHours) * stepHours);
    cursor.minutes(0);
    cursor.seconds(0);
  }

  const tickvals: Array<string> = [];

  for (let tick = cursor.clone(); tick.isSameOrBefore(end); tick = tick.clone().add(stepSeconds, 'seconds')) {
    tickvals.push(tick.toISOString());
  }

  return {
    tickvals,
    // Mirror Plotly's default two-line tick (time over date), but with the date
    // line computed by moment, so "23 gru 2026" replaces "Dec 23, 2026".
    // The separator must be `<br>`: Plotly's buildSVGText replaces `\n` with a
    // plain space (svg_text_utils.js) and only `<br>` becomes a tspan line
    // break — the same token Plotly's own two-line date ticks inject.
    ticktext: tickvals.map((value) => {
      const tick = moment.utc(value).locale(language);

      return `${tick.format('LTS')}<br>${tick.format('ll')}`;
    }),
  };
};

export const getXTicks = (keys: Array<string>, range?: { from: string; to: string }, locale = 'en'): XTicksLayout => {
  const language = String(locale || 'en').split('-')[0];

  // Charts that only know a visible range (an histogram, say) pass an empty `keys`
  // and rely on `range`, so resolve the bounds first and bail only if there are none.
  const from = range?.from ?? keys[0];
  const to = range?.to ?? keys[keys.length - 1];

  if (!from || !to) {
    return { tickvals: [], ticktext: [] };
  }

  const startMs = parseTime(from);
  const endMs = parseTime(to);

  // A reversed range stays on the unusable-range fallback below, hence the >= 0.
  if (startMs.isValid() && endMs.isValid() && endMs.diff(startMs) >= 0 && endMs.diff(startMs) < SUB_DAY_RANGE_MS) {
    return getSubDayXTicks(from, to, language);
  }

  const start = moment.utc(from).startOf('day');
  const end = moment.utc(to).startOf('day');

  if (!start.isValid() || !end.isValid() || end.isBefore(start)) {
    return { tickvals: keys, ticktext: keys.map((key) => parseTime(key).locale(language).format('ll')) };
  }

  const spanDays = end.diff(start, 'days') + 1;
  const step = TICK_STEP_DAYS(spanDays);
  const tickvals: Array<string> = [];

  for (let cursor = start.clone(); cursor.isSameOrBefore(end); cursor = cursor.clone().add(step, 'days')) {
    tickvals.push(cursor.toISOString());
  }

  return {
    tickvals,
    ticktext: tickvals.map((value) =>
      moment
        .utc(value)
        .locale(language)
        .format(spanDays <= 400 ? 'll' : 'LL'),
    ),
  };
};
