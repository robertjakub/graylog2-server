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
import type { ConfigurationField } from 'components/configurationforms/types';
import { translate } from 'i18n/translate';

export const hasAttribute = (array: Array<string>, attribute: string): boolean =>
  array.find((e) => e.toLowerCase() === attribute.toLowerCase()) !== undefined;

// Field labels and descriptions come from the server (`requested_configuration`),
// so this is a render-site chokepoint: unknown ids fall through to the English
// source via `translate()`'s id fallback.
export const optionableLabel = (field: ConfigurationField): string =>
  field.is_optional && field.type !== 'boolean'
    ? translate('{name} (optional)', { name: translate(field.human_name) })
    : translate(field.human_name);

// The Collector Ingest (HTTP) port help is interpolated in Java
// (CollectorIngestHttpTransport.java): "Port to listen on. The collectors
// settings currently direct collectors to port <N>. If you use a different
// port, ...". An exact-key match is unstable across installs with different
// ports, so rebuild it from the port -- but only when the stable suffix
// matches exactly; anything else falls back to a plain translate().
const PORT_HELP_RE =
  /^Port to listen on\. The collectors settings currently direct collectors to port (\d+)\. If you use a different port, ensure the external port is routed correctly to this port\.$/;

export const fieldDescription = (field: ConfigurationField): string => {
  const m = PORT_HELP_RE.exec(field.description);
  if (m) {
    return translate(
      'Port to listen on. The collectors settings currently direct collectors to port {port}. If you use a different port, ensure the external port is routed correctly to this port.',
      { port: m[1] },
    );
  }
  return translate(field.description);
};

export default {
  hasAttribute,
  optionableLabel,
  fieldDescription,
};
