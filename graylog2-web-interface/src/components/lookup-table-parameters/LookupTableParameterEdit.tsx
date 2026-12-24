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

import { Input } from 'components/bootstrap';
import { Accordion, AccordionItem } from 'components/common';
import Select from 'components/common/Select';
import { naturalSortIgnoreCase } from 'util/SortUtils';
import Spinner from 'components/common/Spinner';
import type { LookupTable } from 'logic/lookup-tables/types';
import type { ValidationState } from 'components/common/types';
import useTranslation from 'i18n/useTranslation';

const HELP_TITLE = 'How to use lookup table parameters';

const StyledInlineCode = styled('code')`
  margin: 0 0.25em;
  white-space: nowrap;
`;

type Props = {
  onChange: (fieldName: string, value: string) => void;
  lookupTables: Array<LookupTable>;
  identifier: string | number;
  defaultExpandHelp?: boolean;
  parameter?: {
    lookupTable?: string;
    key?: string;
    defaultValue?: string;
    name?: string;
  };
  validationState?: {
    lookupTable?: [ValidationState, string];
    key?: [ValidationState, string];
  };
};

const LookupTableParameterEdit = ({
  validationState = {},
  onChange,
  lookupTables,
  identifier,
  parameter = {},
  defaultExpandHelp = true,
}: Props) => {
  const { t } = useTranslation();
  const { lookupTable, key: tableKey, defaultValue, name } = parameter;
  const parameterSyntax = `$${name}$`;

  const _handleChange = (fieldName: string) => (value) => {
    onChange(fieldName, value);
  };

  const _handleInputChange =
    (attributeName: string) =>
    ({ target: { value } }: React.ChangeEvent<HTMLInputElement>) =>
      _handleChange(attributeName)(value);

  if (!lookupTables) {
    return <Spinner text={t('Loading lookup tables')} />;
  }

  const lookupTableOptions = lookupTables
    .sort((lt1, lt2) => naturalSortIgnoreCase(lt1.title, lt2.title))
    .map((table) => ({ label: table.title, value: table.name }));

  return (
    <>
      <Input
        id={`lookup-table-parameter-table-${identifier}`}
        name="query-param-table-name"
        label={t('Lookup Table')}
        bsStyle={validationState?.lookupTable?.[0]}
        error={validationState?.lookupTable?.[1]}
        help={t('Select the lookup table to use for retrieving the values.')}>
        <Select
          placeholder={t('Select lookup table')}
          onChange={_handleChange('lookupTable')}
          options={lookupTableOptions}
          value={lookupTable}
          autoFocus
          clearable={false}
          required
        />
      </Input>
      <Input
        type="text"
        id={`lookup-table-parameter-key-${identifier}`}
        label={t('Lookup Table Key')}
        name="key"
        defaultValue={tableKey}
        onChange={_handleInputChange('key')}
        bsStyle={validationState?.key?.[0]}
        help={t('Select the lookup table key')}
        error={validationState?.key?.[0] === 'error' ? validationState?.key?.[1] : undefined}
        spellCheck={false}
        required
      />
      <Input
        id={`lookup-table-parameter-default-value-${identifier}`}
        type="text"
        name="defaultValue"
        label={t('Default Value')}
        help={t('Select a default value in case the lookup result is empty')}
        defaultValue={defaultValue}
        spellCheck={false}
        onChange={_handleInputChange('defaultValue')}
      />

      <Accordion id="lookup-table-parameter-help" defaultActiveKey={defaultExpandHelp ? HELP_TITLE : undefined}>
        <AccordionItem name={HELP_TITLE}>
          <h5>{t('General Usage')}</h5>
          <p>
            {t(
              'After declaring it, the parameter {param} in your query, will be replaced with the list of results from the lookup table. The list of results will be presented in the form of a Lucene BooleanQuery. E.g.:',
              {
                param: <StyledInlineCode>{parameterSyntax}</StyledInlineCode>,
              },
            )}{' '}
            <StyledInlineCode>({t('"foo" OR "bar" OR "baz"')}</StyledInlineCode>
          </p>
          <h5>{t('Behaviour on empty lookup result list')}</h5>
          <p>
            {t(
              'The event definition query is only executed if a value for the parameter is present. If the lookup result is empty, the execution will be skipped and treated as if the {searchQuery} found no messages. If an execution is desired a {defaultValue} that yields the desired search result needs to be provided. For example, (depending on the use case) a wildcard like {wildcard} can be a meaningful Default Value.',
              {
                searchQuery: <i>{t('Search Query')}</i>,
                defaultValue: <i>{t('Default Value')}</i>,
                wildcard: <StyledInlineCode>*</StyledInlineCode>,
              },
            )}
          </p>
          <h5>{t('Limitations')}</h5>
          <p>
            {t(
              'Please note, the maximum number of supported results is depending on the {setting} setting. If the lookup table returns more results, the query will fail in your indexer.',
              { setting: <StyledInlineCode>opensearch_indices_query_bool_max_clause_count</StyledInlineCode> },
            )}
          </p>
        </AccordionItem>
      </Accordion>
    </>
  );
};

export default LookupTableParameterEdit;
