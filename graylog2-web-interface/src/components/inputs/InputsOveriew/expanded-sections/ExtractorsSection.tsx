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
import { useQuery } from '@tanstack/react-query';

import { Extractors } from '@graylog/server-api';

import type { InputSummary } from 'hooks/usePaginatedInputs';
import { Spinner } from 'components/common';
import { Table } from 'components/bootstrap';
import { defaultOnError } from 'util/conditional/onError';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type ExtractorEntry = {
  id: string;
  title: string;
  type: string;
  source_field: string;
  target_field: string;
};

type ExtractorSummaryList = {
  total: number;
  extractors: Array<ExtractorEntry>;
};

const fetchExtractors = (inputId: string): Promise<ExtractorSummaryList> => Extractors.list(inputId);

const useInputExtractors = (inputId: string) =>
  useQuery({
    queryKey: ['input', inputId, 'extractors'],
    queryFn: () =>
      defaultOnError(
        fetchExtractors(inputId),
        translate('Loading extractors failed with status'),
        translate('Could not load extractors'),
      ),
  });

type Props = {
  input: InputSummary;
};

const ExtractorsSection = ({ input }: Props) => {
  const { t } = useTranslation();
  const { data, isInitialLoading, isError } = useInputExtractors(input.id);

  if (isInitialLoading) {
    return <Spinner />;
  }

  if (isError) {
    return <p>{t('Could not load extractors.')}</p>;
  }

  const extractors = data?.extractors ?? [];

  if (extractors.length === 0) {
    return <p>{t('This input has no configured extractors.')}</p>;
  }

  return (
    <Table bordered condensed>
      <thead>
        <tr>
          <th>{t('Title')}</th>
          <th>{t('Type')}</th>
          <th>{t('Source field')}</th>
          <th>{t('Target field')}</th>
        </tr>
      </thead>
      <tbody>
        {extractors.map((extractor) => (
          <tr key={extractor.id}>
            <td>{extractor.title}</td>
            <td>{extractor.type}</td>
            <td>{extractor.source_field}</td>
            <td>{extractor.target_field}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
};

export default ExtractorsSection;
