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

import { ClusterPlugins } from '@graylog/server-api';

import { defaultOnError } from 'util/conditional/onError';
import type { StubResponse } from 'util/UtilityTypes';
import { translate } from 'i18n/translate';

type PluginList = {
  pluginList: StubResponse<typeof ClusterPlugins.list> | undefined;
  isLoading: boolean;
};

const usePluginList = (nodeId: string | undefined): PluginList => {
  const { data, isInitialLoading } = useQuery({
    queryKey: ['plugins', 'list', nodeId],
    queryFn: () =>
      defaultOnError(
        ClusterPlugins.list(nodeId),
        translate('Getting plugins on node "{nodeId}" failed', { nodeId }),
        translate('Could not get plugins'),
      ),
    enabled: nodeId !== undefined,
  });

  return { pluginList: data, isLoading: isInitialLoading };
};

export default usePluginList;
