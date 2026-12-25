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
import enGB_common from './en-GB/common.json';
import enGB_server from './en-GB/server.json';
import enGB_search from './en-GB/search.json';
import enGB_indices from './en-GB/indices.json';
import enGB_events from './en-GB/events.json';
import enGB_datanode from './en-GB/datanode.json';
import enGB_collectors from './en-GB/collectors.json';
import enGB_integrations from './en-GB/integrations.json';
import enGB_pages from './en-GB/pages.json';
import enGB_lookup_tables from './en-GB/lookup-tables.json';
import enGB_inputs_outputs from './en-GB/inputs-outputs.json';
import enGB_users_auth from './en-GB/users-auth.json';
import enGB_system_config from './en-GB/system-config.json';
import enGB_streams from './en-GB/streams.json';
import enGB_pipelines_rules from './en-GB/pipelines-rules.json';
import enGB_content_packs from './en-GB/content-packs.json';
import enGB_sidecars from './en-GB/sidecars.json';
import enGB_preflight from './en-GB/preflight.json';
import de_common from './de-DE/common.json';
import de_server from './de-DE/server.json';
import de_search from './de-DE/search.json';
import de_indices from './de-DE/indices.json';
import de_events from './de-DE/events.json';
import de_datanode from './de-DE/datanode.json';
import de_collectors from './de-DE/collectors.json';
import de_integrations from './de-DE/integrations.json';
import de_pages from './de-DE/pages.json';
import de_lookup_tables from './de-DE/lookup-tables.json';
import de_inputs_outputs from './de-DE/inputs-outputs.json';
import de_users_auth from './de-DE/users-auth.json';
import de_system_config from './de-DE/system-config.json';
import de_streams from './de-DE/streams.json';
import de_pipelines_rules from './de-DE/pipelines-rules.json';
import de_content_packs from './de-DE/content-packs.json';
import de_sidecars from './de-DE/sidecars.json';
import de_preflight from './de-DE/preflight.json';
import pl_common from './pl-PL/common.json';
import pl_server from './pl-PL/server.json';
import pl_search from './pl-PL/search.json';
import pl_indices from './pl-PL/indices.json';
import pl_events from './pl-PL/events.json';
import pl_datanode from './pl-PL/datanode.json';
import pl_collectors from './pl-PL/collectors.json';
import pl_integrations from './pl-PL/integrations.json';
import pl_pages from './pl-PL/pages.json';
import pl_lookup_tables from './pl-PL/lookup-tables.json';
import pl_inputs_outputs from './pl-PL/inputs-outputs.json';
import pl_users_auth from './pl-PL/users-auth.json';
import pl_system_config from './pl-PL/system-config.json';
import pl_streams from './pl-PL/streams.json';
import pl_pipelines_rules from './pl-PL/pipelines-rules.json';
import pl_content_packs from './pl-PL/content-packs.json';
import pl_sidecars from './pl-PL/sidecars.json';
import pl_preflight from './pl-PL/preflight.json';
import fr_common from './fr-FR/common.json';
import fr_server from './fr-FR/server.json';
import fr_search from './fr-FR/search.json';
import fr_indices from './fr-FR/indices.json';
import fr_events from './fr-FR/events.json';
import fr_datanode from './fr-FR/datanode.json';
import fr_collectors from './fr-FR/collectors.json';
import fr_integrations from './fr-FR/integrations.json';
import fr_pages from './fr-FR/pages.json';
import fr_lookup_tables from './fr-FR/lookup-tables.json';
import fr_inputs_outputs from './fr-FR/inputs-outputs.json';
import fr_users_auth from './fr-FR/users-auth.json';
import fr_system_config from './fr-FR/system-config.json';
import fr_streams from './fr-FR/streams.json';
import fr_pipelines_rules from './fr-FR/pipelines-rules.json';
import fr_content_packs from './fr-FR/content-packs.json';
import fr_sidecars from './fr-FR/sidecars.json';
import fr_preflight from './fr-FR/preflight.json';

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
  'en-GB': mergeDomains({
    common: enGB_common,
    server: enGB_server,
    search: enGB_search,
    indices: enGB_indices,
    events: enGB_events,
    datanode: enGB_datanode,
    collectors: enGB_collectors,
    integrations: enGB_integrations,
    pages: enGB_pages,
    'lookup-tables': enGB_lookup_tables,
    'inputs-outputs': enGB_inputs_outputs,
    'users-auth': enGB_users_auth,
    'system-config': enGB_system_config,
    streams: enGB_streams,
    'pipelines-rules': enGB_pipelines_rules,
    'content-packs': enGB_content_packs,
    sidecars: enGB_sidecars,
    preflight: enGB_preflight,
  }),
  'de-DE': mergeDomains({
    common: de_common,
    server: de_server,
    search: de_search,
    indices: de_indices,
    events: de_events,
    datanode: de_datanode,
    collectors: de_collectors,
    integrations: de_integrations,
    pages: de_pages,
    'lookup-tables': de_lookup_tables,
    'inputs-outputs': de_inputs_outputs,
    'users-auth': de_users_auth,
    'system-config': de_system_config,
    streams: de_streams,
    'pipelines-rules': de_pipelines_rules,
    'content-packs': de_content_packs,
    sidecars: de_sidecars,
    preflight: de_preflight,
  }),
  'pl-PL': mergeDomains({
    common: pl_common,
    server: pl_server,
    search: pl_search,
    indices: pl_indices,
    events: pl_events,
    datanode: pl_datanode,
    collectors: pl_collectors,
    integrations: pl_integrations,
    pages: pl_pages,
    'lookup-tables': pl_lookup_tables,
    'inputs-outputs': pl_inputs_outputs,
    'users-auth': pl_users_auth,
    'system-config': pl_system_config,
    streams: pl_streams,
    'pipelines-rules': pl_pipelines_rules,
    'content-packs': pl_content_packs,
    sidecars: pl_sidecars,
    preflight: pl_preflight,
  }),
  'fr-FR': mergeDomains({
    common: fr_common,
    server: fr_server,
    search: fr_search,
    indices: fr_indices,
    events: fr_events,
    datanode: fr_datanode,
    collectors: fr_collectors,
    integrations: fr_integrations,
    pages: fr_pages,
    'lookup-tables': fr_lookup_tables,
    'inputs-outputs': fr_inputs_outputs,
    'users-auth': fr_users_auth,
    'system-config': fr_system_config,
    streams: fr_streams,
    'pipelines-rules': fr_pipelines_rules,
    'content-packs': fr_content_packs,
    sidecars: fr_sidecars,
    preflight: fr_preflight,
  }),
};

export default messagesByLocale;
