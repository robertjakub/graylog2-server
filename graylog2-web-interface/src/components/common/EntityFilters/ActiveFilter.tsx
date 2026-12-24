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
import React, { useState } from 'react';
import { translate } from 'i18n/translate';
import styled from 'styled-components';

import { Button } from 'components/bootstrap';
import type { Attribute } from 'stores/PaginationTypes';
import { Icon } from 'components/common';
import type { Filter, Filters } from 'components/common/EntityFilters/types';
import OverlayDropdown from 'components/common/OverlayDropdown';
import FilterConfiguration from 'components/common/EntityFilters/FilterConfiguration';
import useTranslation from 'i18n/useTranslation';

const Container = styled.div`
  display: flex;
`;

const CenteredButton = styled(Button)`
  display: flex;
  align-items: center;
`;

const FilterValueButton = styled(CenteredButton)<{ $isConflicting: boolean }>`
  &&& {
    text-decoration: ${({ $isConflicting }) => ($isConflicting ? 'line-through' : 'none')};
  }
`;

type FilterValueDropdownProps = {
  attribute: Attribute;
  allActiveFilters: Filters | undefined;
  filter: Filter;
  filterValueRenderer: (value: Filter['value'], title: string) => React.ReactNode | undefined;
  onChangeFilter: (attributeId: string, prevValue: string, newFilter: Filter) => void;
  isConflicting: boolean;
};

// Filter chips show the filter's title. For backend-static-option filters the
// title is a message id and safe to translate; for custom filters the title is
// whatever the user typed, and translating it would rewrite user content (the
// DocumentTitle bug class). Translate only when the value matches a
// backend-defined option.
const displayTitle = (attribute: Attribute, filter: Filter): string => {
  const option = attribute.filter_options?.find((o) => o.value === filter.value);
  return option ? translate(option.title) : filter.title;
};

const FilterValueDropdown = ({
  attribute,
  allActiveFilters,
  onChangeFilter,
  filterValueRenderer,
  filter,
  isConflicting,
}: FilterValueDropdownProps) => {
  const { t } = useTranslation();
  const [show, setShowDropdown] = useState(false);
  const { value, title } = filter;

  const _onToggle = () => {
    setShowDropdown((cur) => !cur);
  };

  const _onClose = () => {
    setShowDropdown(false);
  };

  const onSubmit = (newFilter: { title: string; value: string }) => {
    onChangeFilter(attribute.id, value, { value: newFilter.value, title: newFilter.title });
    _onToggle();
  };

  return (
    <OverlayDropdown
      show={show}
      closeOnSelect={false}
      toggleChild={
        <FilterValueButton
          bsSize="xsmall"
          title={t('Change filter value')}
          $isConflicting={isConflicting}
          disabled={isConflicting}>
          {filterValueRenderer ? filterValueRenderer(value, title) : displayTitle(attribute, filter)}
        </FilterValueButton>
      }
      placement="bottom"
      onToggle={_onToggle}
      onClose={_onClose}
      dropdownZIndex={1050}>
      <FilterConfiguration
        attribute={attribute}
        filterValueRenderer={filterValueRenderer}
        onSubmit={onSubmit}
        filter={filter}
        allActiveFilters={allActiveFilters}
      />
    </OverlayDropdown>
  );
};

type Props = {
  attribute: Attribute;
  filter: Filter;
  allActiveFilters: Filters | undefined;
  filterValueRenderer: (value: string, title: string) => React.ReactNode | undefined;
  onChangeFilter: (attributeId: string, prevValue: string, newFilter: Filter) => void;
  onDeleteFilter: (attributeId: string, filterId: string) => void;
  isConflicting: boolean;
};

const ActiveFilter = ({
  attribute,
  allActiveFilters,
  filter,
  filterValueRenderer,
  onDeleteFilter,
  onChangeFilter,
  isConflicting,
}: Props) => {
  const { t } = useTranslation();
  const { value, title } = filter;

  const onChangeBooleanValue = () => {
    if (attribute.type === 'BOOLEAN') {
      const oppositeFilterOption = attribute.filter_options.find(({ value: optionVal }) => optionVal !== value);
      onChangeFilter(attribute.id, value, { value: oppositeFilterOption.value, title: oppositeFilterOption.title });
    }
  };

  return (
    <Container className="btn-group" data-testid={`${attribute.id}-filter-${value}`}>
      {attribute.type === 'BOOLEAN' && (
        <FilterValueButton
          bsSize="xsmall"
          onClick={isConflicting ? undefined : onChangeBooleanValue}
          title={t('Change filter value')}
          $isConflicting={isConflicting}
          disabled={isConflicting}>
          {filterValueRenderer ? filterValueRenderer(value, title) : displayTitle(attribute, filter)}
        </FilterValueButton>
      )}
      {attribute.type !== 'BOOLEAN' && (
        <FilterValueDropdown
          onChangeFilter={onChangeFilter}
          attribute={attribute}
          filter={filter}
          allActiveFilters={allActiveFilters}
          filterValueRenderer={filterValueRenderer}
          isConflicting={isConflicting}
        />
      )}
      <CenteredButton bsSize="xsmall" onClick={() => onDeleteFilter(attribute.id, value)} title={t('Delete filter')}>
        <Icon name="close" />
      </CenteredButton>
    </Container>
  );
};

export default ActiveFilter;
