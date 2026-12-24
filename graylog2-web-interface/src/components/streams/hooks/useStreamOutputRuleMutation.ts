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
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { StreamDestinationsFilters } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import type { StreamOutputFilterRule } from 'components/streams/StreamDetails/output-filter/Types';
import { translate } from 'i18n/translate';

type StreamOutputParam = { streamId: string; filterOutputRule: StreamOutputFilterRule };

const createStreamOutputRule = async ({ streamId, filterOutputRule }: StreamOutputParam) =>
  StreamDestinationsFilters.createFilter(streamId, filterOutputRule);
const updateStreamOutputRule = async ({ streamId, filterOutputRule }: StreamOutputParam) =>
  StreamDestinationsFilters.updateFilter(streamId, filterOutputRule.id, filterOutputRule);
const removeStreamOutputRule = async ({ streamId, filterId }: { streamId: string; filterId: string }) =>
  StreamDestinationsFilters.deleteFilter(streamId, filterId);

const useStreamOutputRuleMutation = () => {
  const queryClient = useQueryClient();
  const invalidateStreamQueries = () =>
    queryClient.invalidateQueries({
      queryKey: ['streams'],
    });

  const createMutation = useMutation({
    mutationFn: createStreamOutputRule,

    onError: (errorThrown) => {
      UserNotification.error(
        translate('Creating stream output filter rule failed with status: {error}', { error: errorThrown }),
        translate('Could not create stream output filter rule'),
      );
    },

    onSuccess: () => {
      UserNotification.success(
        translate('Stream Output filter rule has been successfully created.'),
        translate('Success!'),
      );
      invalidateStreamQueries();
    },
  });
  const updateMutation = useMutation({
    mutationFn: updateStreamOutputRule,

    onError: (errorThrown) => {
      UserNotification.error(
        translate('Updating stream output filter rule failed with status: {error}', { error: errorThrown }),
        translate('Could not update stream output filter rule'),
      );
    },

    onSuccess: () => {
      UserNotification.success(
        translate('Stream Output filter rule has been successfully updated.'),
        translate('Success!'),
      );
      invalidateStreamQueries();
    },
  });
  const removeMutation = useMutation({
    mutationFn: removeStreamOutputRule,

    onError: (errorThrown) => {
      UserNotification.error(
        translate('Deleting stream output filter rule failed with status: {error}', { error: errorThrown }),
        translate('Could not delete stream output filter rule'),
      );
    },

    onSuccess: () => {
      UserNotification.success(
        translate('Stream Output filter rule has been successfully removed.'),
        translate('Success!'),
      );
      invalidateStreamQueries();
    },
  });

  return {
    createStreamOutputRule: createMutation.mutateAsync,
    updateStreamOutputRule: updateMutation.mutateAsync,
    removeStreamOutputRule: removeMutation.mutateAsync,
  };
};

export default useStreamOutputRuleMutation;
