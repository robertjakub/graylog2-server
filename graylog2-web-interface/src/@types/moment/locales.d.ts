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

// moment ships locale bundles as plain JS without per-locale typings; these
// side-effect imports (see src/i18n/momentLocale.ts) only need module declarations.
declare module 'moment/locale/de';
declare module 'moment/locale/pl';
declare module 'moment/locale/fr';
