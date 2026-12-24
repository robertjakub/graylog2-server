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
import React from 'react';

import { translate } from 'i18n/translate';

type OTXAdapterSummaryProps = {
  dataAdapter: {
    config: {
      indicator: string;
      api_key?: string;
      api_url: string;
      http_user_agent: string;
      http_connect_timeout: number;
      http_write_timeout: number;
      http_read_timeout: number;
    };
  };
};

const OTXAdapterSummary = ({ dataAdapter: { config } }: OTXAdapterSummaryProps) => (
  <dl>
    <dt>{translate('Indicator')}</dt>
    <dd>{config.indicator}</dd>
    <dt>{translate('OTX API Key')}</dt>
    <dd>{config.api_key || 'n/a'}</dd>
    <dt>{translate('OTX API URL')}</dt>
    <dd>{config.api_url}</dd>
    <dt>{translate('HTTP User-Agent')}</dt>
    <dd>{config.http_user_agent}</dd>
    <dt>{translate('HTTP Connect Timeout')}</dt>
    <dd>{config.http_connect_timeout} ms</dd>
    <dt>{translate('HTTP Write Timeout')}</dt>
    <dd>{config.http_write_timeout} ms</dd>
    <dt>{translate('HTTP Read Timeout')}</dt>
    <dd>{config.http_read_timeout} ms</dd>
  </dl>
);

export default OTXAdapterSummary;
