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
import styled, { css } from 'styled-components';

import { ConfirmDialog, DataTable, Spinner, PaginatedList, SearchForm, QueryHelper } from 'components/common';
import useAllStreams from 'components/streams/hooks/useAllStreams';
import { DEFAULT_PAGINATION } from 'stores/PaginationTypes';
import usePaginationQueryParameter from 'hooks/usePaginationQueryParameter';
import usePipelineConnections from 'hooks/usePipelineConnections';
import usePipelineMutations from 'hooks/usePipelineMutations';
import usePipelinesPaginated from 'hooks/usePipelinesPaginated';
import { useProcessingLoadContext } from 'components/pipelines/processing-load';
import { translate } from 'i18n/translate';

import type { PipelineType } from './types';
import PipelineListItem from './PipelineListItem';

const StyledPaginatedList = styled(PaginatedList)`
  .pagination {
    margin: 0;
  }
`;

const SpinnerWrapper = styled.div(
  ({ theme }) => css`
    font-size: ${theme.fonts.size.h3};
    padding: ${theme.spacings.xxs} ${theme.spacings.sm};
  `,
);

const Header = styled.div`
  display: flex;
`;

const PipelineFilter = ({ query, onSearch }: { query: string; onSearch: (query: string) => void }) => (
  <SearchForm
    query={query}
    onSearch={onSearch}
    queryHelpComponent={<QueryHelper entityName={translate('Pipeline')} />}
    wrapperClass="has-bm"
    onReset={() => onSearch('')}
    topMargin={0}
  />
);

const ProcessingTimelineComponent = () => {
  const { metricsEnabled } = useProcessingLoadContext();
  const { data: connections } = usePipelineConnections();
  const { page, pageSize: perPage, resetPage, setPagination } = usePaginationQueryParameter();
  const [query, setQuery] = useState('');
  const [pendingDeletePipeline, setPendingDeletePipeline] = useState<PipelineType | undefined>(undefined);
  const { data: streams } = useAllStreams();
  const { deletePipeline } = usePipelineMutations();
  const { data: paginatedPipelinesData, isInitialLoading: isLoadingPipelines } = usePipelinesPaginated({
    page,
    perPage,
    query,
  });
  const { pipelines, total } = paginatedPipelinesData;

  const isLoading = !pipelines || !streams || !connections;

  if (isLoading) {
    return <Spinner />;
  }

  const handleSearch = (newQuery: string) => {
    resetPage();
    setQuery(newQuery);
  };

  const searchFilter = (
    <Header>
      <PipelineFilter query={query} onSearch={handleSearch} />
      {isLoadingPipelines && (
        <SpinnerWrapper>
          <Spinner text="" delay={0} />
        </SpinnerWrapper>
      )}
    </Header>
  );

  const _headerCellFormatter = (header: string) => {
    let className;

    if (header === 'Actions') {
      className = 'actions';
    }

    // `header` doubles as the column identity (see the 'Actions' check above),
    // so it stays an English key and is translated here, at render.
    return <th className={className}>{translate(header)}</th>;
  };

  const _deletePipeline = (pipeline: PipelineType) => {
    setPendingDeletePipeline(pipeline);
  };

  const _deletePipelineConfirmed = () => {
    const pipeline = pendingDeletePipeline;

    setPendingDeletePipeline(undefined);
    if (pipeline) {
      deletePipeline({ pipelineId: pipeline.id }).then(() => {
        setPagination({ page: Math.max(DEFAULT_PAGINATION.page, page - 1) });
      });
    }
  };
  const dataRowFormater = (pipelineItem: PipelineType) => (
    <PipelineListItem
      pipeline={pipelineItem}
      pipelines={pipelines}
      connections={connections}
      streams={streams}
      onDeletePipeline={() => _deletePipeline(pipelineItem)}
    />
  );
  const headers = [
    'Pipeline',
    'Connected to Streams',
    'Processing Errors',
    ...(metricsEnabled ? ['Pipeline Load (15m)'] : []),
    'Processing Timeline',
    'Actions',
  ];

  return (
    <div>
      <StyledPaginatedList totalItems={total}>
        <DataTable
          id="processing-timeline"
          headers={headers}
          headerCellFormatter={_headerCellFormatter}
          rows={pipelines}
          customFilter={searchFilter}
          filterKeys={[]}
          filterLabel={translate('Filter Pipelines')}
          noDataText={translate('No pipelines have been found')}
          dataRowFormatter={dataRowFormater}
        />
      </StyledPaginatedList>
    {pendingDeletePipeline && (
      <ConfirmDialog
        title={translate('Delete pipeline')}
        show
        btnConfirmStyle="danger"
        onConfirm={_deletePipelineConfirmed}
        onCancel={() => setPendingDeletePipeline(undefined)}>
        {translate('Do you really want to delete pipeline "{title}"? This action cannot be undone.', {
          title: pendingDeletePipeline.title,
        })}
      </ConfirmDialog>
    )}
    </div>
  );
};

export default ProcessingTimelineComponent;
