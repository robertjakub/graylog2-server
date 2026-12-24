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
import type { FieldValueProvider } from 'graylog-web-plugin/plugin';

import useTranslation from 'i18n/useTranslation';

import CommonFieldValueProviderSummary from './CommonFieldValueProviderSummary';

type Props = React.ComponentProps<FieldValueProvider['summaryComponent']>;

const TemplateFieldValueProviderSummary = ({ ...props }: Props) => {
  const { t } = useTranslation();
  const { config } = props;

  return (
    <CommonFieldValueProviderSummary {...props}>
      <>
        <tr>
          <td>{t('Value source')}</td>
          <td>{t('Template')}</td>
        </tr>
        <tr>
          <td>{t('Template')}</td>
          <td>{config.providers[0].template}</td>
        </tr>
        <tr>
          <td>{t('Validate that all Template values are set')}</td>
          <td>{config.providers[0].require_values ? translate('Yes') : translate('No')}</td>
        </tr>
        <tr>
          <td>{t('Exclude empty fields')}</td>
          <td>{config.providers[0].exclude_empty_fields ? translate('Yes') : translate('No')}</td>
        </tr>
      </>
    </CommonFieldValueProviderSummary>
  );
};

export default TemplateFieldValueProviderSummary;
