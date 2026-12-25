/*
 * Copyright (C) 2020 Graylog, Inc.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the Server Side Public License, version 1,
 * as published by MongoDB, Inc.
 *
 * You should have received a copy of the Server Side Public License
 * along with this program. If not, see
 * <http://www.mongodb.com/licensing/server-side-public-license>.
 */
import type { Locale } from 'date-fns';
// `react-day-picker` renders month captions, weekday names and the outside-day
// styling from a date-fns `Locale`, and falls back to its bundled `enUS` when none
// is passed. moment already follows the UI language (see `momentLocale.ts`), so
// without this map the calendar was the one place still showing English in a
// translated UI.
import { de, enGB, enUS, fr, pl } from 'date-fns/locale';

/**
 * The date-fns locale for a supported UI locale. Unknown locales fall back to
 * `enUS`, matching how the message catalogs fall back to `DEFAULT_LOCALE`.
 *
 * `en-GB` is matched on the full tag (not the language subtag) so the calendar
 * uses the day-first `enGB` locale — date order is the one place where the
 * derived en-GB catalog legitimately differs from `en-US` formatting.
 */
export const getDateFnsLocale = (locale: string): Locale => {
  const normalized = String(locale || 'en');

  if (normalized.toLowerCase() === 'en-gb') {
    return enGB;
  }

  const language = normalized.split('-')[0];

  switch (language) {
    case 'de':
      return de;
    case 'pl':
      return pl;
    case 'fr':
      return fr;
    default:
      return enUS;
  }
};
