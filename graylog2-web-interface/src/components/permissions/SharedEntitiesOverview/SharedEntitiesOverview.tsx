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
import { useState, useEffect, useMemo } from 'react';
import styled from 'styled-components';

import type { Pagination } from 'stores/PaginationTypes';
import type { PaginatedEntityShares } from 'actions/permissions/EntityShareActions';
import { DataTable, PaginatedList, Spinner, NoSearchResult } from 'components/common';
import { CAPABILITY_LABELS, SHARED_ENTITY_LABELS } from 'components/permissions/sharedEntityLabels';
import usePluggableSharedEntityTableElements from 'hooks/usePluggableSharedEntityTableElements';
import { translate } from 'i18n/translate';
import useTranslation from 'i18n/useTranslation';

import SharedEntitiesFilter from './SharedEntitiesFilter';
import SharedEntitiesOverviewItem from './SharedEntitiesOverviewItem';

const TABLE_HEADERS = ['Entity Name', 'Entity Type', 'Owner', 'Capability'];
const DEFAULT_PAGINATION = {
  page: 1,
  perPage: 10,
  query: '',
};

type Props = {
  entityType: string;
  searchPaginated: (pagination: Pagination) => Promise<PaginatedEntityShares>;
  setLoading: (loading: boolean) => void;
};

const StyledPaginatedList = styled(PaginatedList)`
  .pagination {
    margin: 0;
  }
`;

const _sharedEntityOverviewItem = (sharedEntity, { granteeCapabilities } = { granteeCapabilities: undefined }) => {
  const capability = granteeCapabilities?.[sharedEntity.id];
  const capabilityTitle = CAPABILITY_LABELS[capability] ? translate(CAPABILITY_LABELS[capability]) : capability;

  return <SharedEntitiesOverviewItem sharedEntity={sharedEntity} capabilityTitle={capabilityTitle} />;
};

const _loadSharedEntities = (pagination, searchPaginated, setPaginatedEntityShares, setLoading) => {
  setLoading(true);

  searchPaginated(pagination).then((paginatedEntityShares) => {
    setLoading(false);
    setPaginatedEntityShares(paginatedEntityShares);
  });
};

const SharedEntitiesOverview = ({ entityType, searchPaginated, setLoading }: Props) => {
  const { t } = useTranslation();
  const [paginatedEntityShares, setPaginatedEntityShares] = useState<PaginatedEntityShares | undefined>();
  const [pagination, setPagination] = useState<Pagination>(DEFAULT_PAGINATION);
  const { list, context, pagination: { total } = { total: 0 } } = paginatedEntityShares || {};
  const { page, query, additionalQueries } = pagination;
  const { pluggableAttributes } = usePluggableSharedEntityTableElements();

  useEffect(
    () => _loadSharedEntities(pagination, searchPaginated, setPaginatedEntityShares, setLoading),
    [pagination, searchPaginated, setLoading],
  );
  const tableHeaders = useMemo(
    () => [...TABLE_HEADERS.map((header) => t(header)), ...(pluggableAttributes && pluggableAttributes.attributeNames)],
    [pluggableAttributes, t],
  );
  const _handleSearch = (newQuery: string) => setPagination({ ...pagination, query: newQuery });
  const _handleFilter = (param: string, value: string) =>
    setPagination({ ...pagination, query, additionalQueries: { ...additionalQueries, [param]: value } });

  if (!paginatedEntityShares) {
    return <Spinner />;
  }

  return (
    <>
      <p className="description">
        {t('Found {total} entities which are shared with the {entityType}.', {
          total,
          // {entityType} is a raw type key ('user' from the only caller today);
          // interpolate its translated label so the sentence doesn't render an
          // English enum value inside a translated frame. Grammar (pl case,
          // fr/de articles) flagged for native review — see STATUS.md.
          entityType: SHARED_ENTITY_LABELS[entityType] ? translate(SHARED_ENTITY_LABELS[entityType]) : entityType,
        })}
      </p>
      <StyledPaginatedList
        activePage={page}
        totalItems={total}
        onChange={(newPage, newPerPage) => setPagination({ ...pagination, page: newPage, perPage: newPerPage })}
        useQueryParameter={false}>
        <DataTable
          customFilter={<SharedEntitiesFilter onSearch={_handleSearch} onFilter={_handleFilter} />}
          dataRowFormatter={(sharedEntity) => _sharedEntityOverviewItem(sharedEntity, context)}
          filterKeys={[]}
          noDataText={<NoSearchResult>{t('No shared entities have been found.')}</NoSearchResult>}
          headers={tableHeaders}
          id="shared-entities"
          rowClassName="no-bm"
          rows={list.toJS()}
          sortByKey="type"
        />
      </StyledPaginatedList>
    </>
  );
};

export default SharedEntitiesOverview;
