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

import mockedPermissions from 'logic/permissions/mocked';
import { SearchForm, Select } from 'components/common';
import { CAPABILITY_LABELS, SHARED_ENTITY_LABELS } from 'components/permissions/sharedEntityLabels';
import { translate } from 'i18n/translate';

import SharedEntitiesQueryHelper from './SharedEntitiesQueryHelper';

type Props = {
  onSearch: (query: string) => void;
  onFilter: (param: string, value: string) => void;
};

const StyledSearchForm = styled(SearchForm)`
  display: inline-block;

  margin-bottom: 10px;
  margin-right: 15px;
`;

const Filters = styled.div`
  display: inline-block;
  vertical-align: top;

  margin-right: 15px;
  margin-bottom: 10px;
`;

const SelectWrapper = styled.div`
  display: inline-flex;
  align-items: center;
  vertical-align: top;

  width: 260px;
  margin-left: 10px;
  margin-right: 10px;

  white-space: nowrap;
`;

const StyledSelect = styled(Select)`
  width: 300px;
  margin-left: 10px;
`;

const SharedEntitiesFilter = ({ onSearch, onFilter }: Props) => {
  // Labels translate per render (module-level translate() would freeze the
  // locale at import time); option values stay the raw backend query keys.
  const entityTypeOptions = Object.keys(mockedPermissions.availableEntityTypes).map((key) => ({
    label: SHARED_ENTITY_LABELS[key] ? translate(SHARED_ENTITY_LABELS[key]) : key,
    value: key,
  }));
  const capabilityOptions = Object.keys(mockedPermissions.availableCapabilities).map((key) => ({
    label: CAPABILITY_LABELS[key] ? translate(CAPABILITY_LABELS[key]) : key,
    value: key,
  }));

  return (
    <>
      <StyledSearchForm
        onReset={() => onSearch('')}
        onSearch={onSearch}
        queryHelpComponent={<SharedEntitiesQueryHelper />}
        topMargin={0}
      />

      <Filters>
        <SelectWrapper>
          <label htmlFor="entity-type-select">{translate('Entity Type')}</label>
          <StyledSelect
            inputId="entity-type-select"
            onChange={(entityType: string) => onFilter('entity_type', entityType)}
            options={entityTypeOptions}
            placeholder={translate('Filter entity types')}
          />
        </SelectWrapper>
        <SelectWrapper>
          <label htmlFor="capability-select">{translate('Capability')}</label>
          <StyledSelect
            inputId="capability-select"
            onChange={(capability: string) => onFilter('capability', capability)}
            options={capabilityOptions}
            placeholder={translate('Filter capabilities')}
          />
        </SelectWrapper>
      </Filters>
    </>
  );
};

export default SharedEntitiesFilter;
