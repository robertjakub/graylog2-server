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

// en-US catalog ids for the shareable-entity type and capability labels shown in
// SharedEntitiesOverview (Type/Capability columns + the filter dropdowns). Values
// are validated against the catalog by the variableIds gate
// (src/i18n/variableIds.test.ts), which resolves the map-indexed call sites in
// the components. Unknown backend types/capabilities fall back to the raw string
// at those call sites — the same graceful degradation as VIEWABLE_ENTITY_KEYS in
// RestrictedAccessTooltip. Keys mirror the backend shareable entity types
// (logic/permissions/mocked.ts `availableEntityTypes` plus 'user').
// NOTE: the gate's call-site regex also scans comments (its documented limit),
// so don't put translate()-with-a-constant examples in this file.
export const SHARED_ENTITY_LABELS: Record<string, string> = {
  stream: 'Stream',
  dashboard: 'Dashboard',
  search: 'Saved Search',
  search_filter: 'Search Filter',
  event_definition: 'Event Definition',
  event_procedure: 'Event Procedure',
  notification: 'Notification',
  report: 'Report',
  sigma_rule: 'Sigma Rule',
  user: 'User',
};

export const CAPABILITY_LABELS: Record<string, string> = {
  own: 'Owner',
  view: 'Viewer',
  manage: 'Manager',
};
