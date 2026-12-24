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

import { SystemInputs } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import { translate } from 'i18n/translate';

import { KEY_PREFIX } from './usePaginatedInputs';

const createInput = async ({ input }): Promise<{ id: string }> => SystemInputs.create(input);
const updateInput = async ({ input, inputId }): Promise<{ id: string }> => SystemInputs.update(input, inputId);
const deleteInput = async ({ inputId }): Promise<void> => SystemInputs.terminate(inputId);

const useInputMutations = () => {
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: createInput,
    onError: (errorThrown) => {
      UserNotification.error(
        translate('Saving input failed with status: {error}', { error: errorThrown }),
        translate('Could not save input'),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully created.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: KEY_PREFIX });
    },
  });
  const updateMutation = useMutation({
    mutationFn: updateInput,
    onError: (errorThrown) => {
      UserNotification.error(
        translate('Updating input failed with status: {error}', { error: errorThrown }),
        translate('Could not update input'),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully updated.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: ['inputs'] });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteInput,
    onError: (errorThrown) => {
      UserNotification.error(
        translate('Deleting input failed with status: {error}', { error: errorThrown }),
        translate('Could not delete input'),
      );
    },
    onSuccess: () => {
      UserNotification.success(translate('Input has been successfully deleted.'), translate('Success!'));
      queryClient.invalidateQueries({ queryKey: KEY_PREFIX });
    },
  });

  return {
    createInput: createMutation.mutateAsync,
    updateInput: updateMutation.mutateAsync,
    deleteInput: deleteMutation.mutateAsync,
  };
};

export default useInputMutations;
