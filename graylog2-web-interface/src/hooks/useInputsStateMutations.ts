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

import { ClusterInputState } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import type { InputSummary } from 'hooks/usePaginatedInputs';
import { INPUT_STATES_QUERY_KEY } from 'hooks/useInputsStates';
import { translate } from 'i18n/translate';

type PROPS = {
  inputId: string;
};

const startInput = async ({ inputId }: PROPS) => ClusterInputState.start(inputId);
const stopInput = async ({ inputId }: PROPS) => ClusterInputState.stop(inputId);
const setupInput = async ({ inputId }: PROPS) => ClusterInputState.setup(inputId);

const useInputStateMutations = (input: InputSummary) => {
  const queryClient = useQueryClient();

  const startMutation = useMutation({
    mutationFn: startInput,
    onError: (error) => {
      UserNotification.error(
        translate('Error starting input ‘{title}’: {error}', { title: input.title, error: error }),
        translate('Input ‘{title}’ could not be started', { title: input.title }),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully started.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: INPUT_STATES_QUERY_KEY });
    },
  });
  const stopMutation = useMutation({
    mutationFn: stopInput,
    onError: (error) => {
      UserNotification.error(
        translate('Error stopping input ‘{title}’: {error}', { title: input.title, error: error }),
        translate('Input ‘{title}’ could not be stopped', { title: input.title }),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully stopped.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: INPUT_STATES_QUERY_KEY });
    },
  });
  const setupMutation = useMutation({
    mutationFn: setupInput,
    onError: (error) => {
      UserNotification.error(
        translate('Error entering setup mode ‘{title}’: {error}', { title: input.title, error: error }),
        translate('Input ‘{title}’ could not set to setup mode', { title: input.title }),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully deleted.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: INPUT_STATES_QUERY_KEY });
    },
  });

  return {
    startInput: startMutation.mutateAsync,
    stopInput: stopMutation.mutateAsync,
    setupInput: setupMutation.mutateAsync,
  };
};

export default useInputStateMutations;
