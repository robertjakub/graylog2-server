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

import { Section } from 'components/common';
import { translate } from 'i18n/translate';

import styles from './TemplateFieldValueProviderPreview.css';

const TemplateFieldValueProviderPreview = () => (
  <Section className={styles.templatePreview} title={translate('Available Fields in Template')} titleAs="h3">
    <p>
      {translate(
        'It is possible to enrich generated Events with dynamic values. You can access Fields from the Event context with {fieldExample}. Available Fields in the Template depend on the condition that created the Event:',
        {
          // eslint-disable-next-line no-template-curly-in-string
          fieldExample: <code>{'${source.<fieldName>}'}</code>,
        },
      )}
    </p>
    <ul>
      <li>
        <b>{translate('Filter:')}</b> {translate('All Fields in the original log message')}
      </li>
      <li>
        <b>{translate('Aggregation:')}</b> {translate('Fields set in Group By with their original names')}
      </li>
      <li>
        <b>{translate('Correlation:')}</b> {translate('All Fields in the last matched and non-negated Event')}
      </li>
    </ul>
  </Section>
);
export default TemplateFieldValueProviderPreview;
