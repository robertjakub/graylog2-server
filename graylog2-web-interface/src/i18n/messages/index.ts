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
import type { SupportedLocale } from 'i18n/locales';

import en_common from './en-US/common.json';
import en_server from './en-US/server.json';
import en_search from './en-US/search.json';
import en_indices from './en-US/indices.json';
import en_events from './en-US/events.json';
import en_datanode from './en-US/datanode.json';
import en_collectors from './en-US/collectors.json';
import en_integrations from './en-US/integrations.json';
import en_pages from './en-US/pages.json';
import en_lookup_tables from './en-US/lookup-tables.json';
import en_inputs_outputs from './en-US/inputs-outputs.json';
import en_users_auth from './en-US/users-auth.json';
import en_system_config from './en-US/system-config.json';
import en_streams from './en-US/streams.json';
import en_pipelines_rules from './en-US/pipelines-rules.json';
import en_content_packs from './en-US/content-packs.json';
import en_sidecars from './en-US/sidecars.json';
import en_preflight from './en-US/preflight.json';

export type Messages = Record<string, string>;

/**
 * The message catalogs are split into functional domain files under
 * `messages/<locale>/<domain>.json`. They are merged here in this fixed order;
 * the merged object is the catalog consumed by `AppIntlProvider` and the tests.
 *
 * Adding a domain: one file per locale + one entry here. Adding a key: append it
 * to the domain file that matches the feature area it is rendered in (see
 * `src/i18n/README.md`); keys only reachable through render-site chokepoints
 * (server-provided strings) belong in `server.json`.
 */
const DOMAIN_ORDER = [
  'common',
  'server',
  'search',
  'indices',
  'events',
  'datanode',
  'collectors',
  'integrations',
  'pages',
  'lookup-tables',
  'inputs-outputs',
  'users-auth',
  'system-config',
  'streams',
  'pipelines-rules',
  'content-packs',
  'sidecars',
  'preflight',
] as const;

type DomainCatalogs = Record<(typeof DOMAIN_ORDER)[number], Messages>;

const mergeDomains = (domains: DomainCatalogs): Messages =>
  DOMAIN_ORDER.reduce<Messages>((merged, domain) => Object.assign(merged, domains[domain]), {});

const messagesByLocale: Record<SupportedLocale, Messages> = {
  'en-US': mergeDomains({
    common: en_common,
    server: en_server,
    search: en_search,
    indices: en_indices,
    events: en_events,
    datanode: en_datanode,
    collectors: en_collectors,
    integrations: en_integrations,
    pages: en_pages,
    'lookup-tables': en_lookup_tables,
    'inputs-outputs': en_inputs_outputs,
    'users-auth': en_users_auth,
    'system-config': en_system_config,
    streams: en_streams,
    'pipelines-rules': en_pipelines_rules,
    'content-packs': en_content_packs,
    sidecars: en_sidecars,
    preflight: en_preflight,
  }),
};

export default messagesByLocale;
