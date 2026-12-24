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
import { useQuery } from '@tanstack/react-query';
import groupBy from 'lodash/groupBy';

import { SystemCatalog } from '@graylog/server-api';

import EntityIndex from 'logic/content-packs/EntityIndex';
import { defaultOnError } from 'util/conditional/onError';
import { translate } from 'i18n/translate';

const useEntityIndex = () => {
  const { data: entityIndex, isLoading } = useQuery({
    queryKey: ['catalog', 'entity-index'],
    queryFn: () =>
      defaultOnError(
        SystemCatalog.showEntityIndex(),
        translate('Loading entity index failed with status'),
        translate('Could not load entity index'),
      ),
    select: (result) =>
      groupBy(
        result.entities.map((e) => EntityIndex.fromJSON(e)),
        'type.name',
      ),
  });

  return { entityIndex, isLoading };
};

export default useEntityIndex;
