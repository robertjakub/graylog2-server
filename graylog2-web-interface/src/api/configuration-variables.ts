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
import merge from 'lodash/merge';

import { SidecarConfigurationVariables } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import { translate } from 'i18n/translate';

export const fetchAllConfigurationVariables = () => {
  const promise = SidecarConfigurationVariables.listConfigurationVariables();

  promise.catch((error: unknown) => {
    UserNotification.error(
      translate('Fetching configuration variables failed with status: {error}', { error: error }),
      translate('Could not retrieve configuration variables'),
    );
  });

  return promise;
};

export const saveConfigurationVariable = (configurationVariable: {
  id: string;
  name: string;
  description: string;
  content: string;
}) => {
  const request = {
    id: configurationVariable.id,
    name: configurationVariable.name,
    description: configurationVariable.description,
    content: configurationVariable.content,
  };

  const isCreate = configurationVariable.id === '';
  const action = isCreate ? 'created' : 'updated';

  const promise = isCreate
    ? SidecarConfigurationVariables.createConfigurationVariable(request)
    : SidecarConfigurationVariables.updateConfigurationVariable(configurationVariable.id, request);

  promise.then(
    () => {
      UserNotification.success(
        translate('Configuration variable "{name}" successfully {action}', {
          name: configurationVariable.name,
          action: action,
        }),
      );
    },
    (error: { message?: string }) => {
      UserNotification.error(
        translate('Saving variable "{name}" failed with status: {error}', {
          name: configurationVariable.name,
          error: error.message,
        }),
        translate('Could not save variable'),
      );
    },
  );

  return promise;
};

export const deleteConfigurationVariable = (configurationVariable: { id: string; name: string }) => {
  const promise = SidecarConfigurationVariables.deleteConfigurationVariable(configurationVariable.id);

  promise.then(
    () => {
      UserNotification.success(
        translate('Configuration variable "{name}" successfully deleted', { name: configurationVariable.name }),
      );
    },
    (error: { message?: string }) => {
      UserNotification.error(
        translate('Deleting variable "{name}" failed with status: {error}', {
          name: configurationVariable.name,
          error: error.message,
        }),
        translate('Could not delete variable'),
      );
    },
  );

  return promise;
};

export const validateConfigurationVariable = (
  configurationVariable: Parameters<typeof SidecarConfigurationVariables.validateConfigurationVariable>[0],
) => {
  const payload = merge(
    {
      id: ' ',
      name: ' ',
      content: ' ',
    },
    configurationVariable,
  );

  const promise = SidecarConfigurationVariables.validateConfigurationVariable(payload);

  promise.catch((error: { message?: string }) => {
    UserNotification.error(
      translate('Validating variable "{name}" failed with status: {error}', {
        name: configurationVariable.name,
        error: error.message,
      }),
      translate('Could not validate variable'),
    );
  });

  return promise;
};

export const getConfigurationsForVariable = (configurationVariable: { id: string }) => {
  const promise = SidecarConfigurationVariables.getConfigurationVariablesConfigurations(configurationVariable.id);

  promise.catch((error: unknown) => {
    UserNotification.error(
      translate('Fetching configurations for this variable failed with status: {error}', { error: error }),
    );
  });

  return promise;
};
