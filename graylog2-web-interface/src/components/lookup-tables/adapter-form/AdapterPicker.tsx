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
import * as React from 'react';
import styled from 'styled-components';
import { useField } from 'formik';

import { defaultCompare as naturalSort } from 'logic/DefaultCompare';
import { Input, Button } from 'components/bootstrap';
import { Select } from 'components/common';
import type { LookupTableAdapter } from 'logic/lookup-tables/types';
import useTranslation from 'i18n/useTranslation';

const StyledSelect = styled(Select)`
  flex: 1 1 auto;
  min-width: 0;
`;

const StyledButton = styled(Button)`
  flex: 0 0 auto;
  margin-left: 0.5rem;
  white-space: nowrap;
`;

type Props = {
  onCreateClick: () => void;
  dataAdapters?: Array<LookupTableAdapter>;
};

function DataAdapterPicker({ onCreateClick, dataAdapters = [] }: Props) {
  const { t } = useTranslation();
  const [, { value, touched, error }, { setTouched, setValue }] = useField('data_adapter_id');
  const sortedAdapters = dataAdapters
    .map((adapter: LookupTableAdapter) => ({ value: adapter.id, label: `${adapter.title} (${adapter.name})` }))
    .sort((a, b) => naturalSort(a.label.toLowerCase(), b.label.toLowerCase()));

  const errorMessage = touched ? error : '';

  return (
    <fieldset>
      <Input
        id="data-adapter-select"
        label={t('Data Adapter')}
        required
        bsStyle={errorMessage ? 'error' : undefined}
        labelClassName="d-block mb-1"
        wrapperClassName="d-block"
        formGroupClassName="mb-3">
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}>
          <StyledSelect
            placeholder={t('Select a data adapter')}
            clearable={false}
            options={sortedAdapters}
            onBlur={() => setTouched(true)}
            onChange={(v) => setValue(v)}
            value={value}
          />
          <StyledButton type="button" aria-label={t('Create Data Adapter')} onClick={onCreateClick}>
            {t('Create Data Adapter')}
          </StyledButton>
        </div>
        <div className={`mb-1 ${errorMessage ? 'text-danger' : 'text-muted'}`}>
          {errorMessage || 'Select an existing data adapter'}
        </div>
      </Input>
    </fieldset>
  );
}

export default DataAdapterPicker;
