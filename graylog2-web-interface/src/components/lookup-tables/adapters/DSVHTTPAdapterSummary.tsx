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

import useTranslation from 'i18n/useTranslation';

type DSVHTTPAdapterConfig = {
  url: string;
  separator: string;
  line_separator: string;
  quotechar: string;
  ignorechar: string;
  key_column: string;
  value_column: string;
  check_interval: number;
  case_insensitive_lookup: boolean;
};

type Props = {
  dataAdapter: {
    config: DSVHTTPAdapterConfig;
  };
};

const DSVHTTPAdapterSummary = ({ dataAdapter }: Props) => {
  const { t } = useTranslation();
  const { config } = dataAdapter;

  return (
    <dl>
      <dt>{t('File URL')}</dt>
      <dd>{config.url}</dd>
      <dt>{t('Separator')}</dt>
      <dd>
        <code>{config.separator}</code>
      </dd>
      <dt>{t('Line Separator')}</dt>
      <dd>
        <code>{config.line_separator}</code>
      </dd>
      <dt>{t('Quote character')}</dt>
      <dd>
        <code>{config.quotechar}</code>
      </dd>
      <dt>{t('Ignore lines starting with')}</dt>
      <dd>
        <code>{config.ignorechar}</code>
      </dd>
      <dt>{t('Key column')}</dt>
      <dd>{config.key_column}</dd>
      <dt>{t('Value column')}</dt>
      <dd>{config.value_column}</dd>
      <dt>{t('Check interval')}</dt>
      <dd>{config.check_interval} seconds</dd>
      <dt>{t('Case-insensitive lookup')}</dt>
      <dd>{config.case_insensitive_lookup ? 'yes' : 'no'}</dd>
    </dl>
  );
};

export default DSVHTTPAdapterSummary;
