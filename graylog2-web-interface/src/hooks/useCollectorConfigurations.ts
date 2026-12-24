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
import { useQuery } from '@tanstack/react-query';

import { SidecarConfigurations } from '@graylog/server-api';

import * as URLUtils from 'util/URLUtils';
import UserNotification from 'util/UserNotification';
import fetch from 'logic/rest/FetchProvider';
import type { Configuration, ConfigurationSidecarsResponse, ConfigurationSummary } from 'components/sidecars/types';
import { translate } from 'i18n/translate';

const SOURCE_URL = '/sidecar';
export const COLLECTOR_CONFIGURATIONS_QUERY_KEY = ['collector-configurations'] as const;

type PaginatedConfigurationsState = {
  paginatedConfigurations: Array<ConfigurationSummary>;
  query: string;
  total: number;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
  };
};

const _fetch = ({ query, page, pageSize }: { query?: string; page?: number; pageSize?: number }) =>
  SidecarConfigurations.listConfigurations(undefined, page, pageSize, query || undefined);

export const fetchAllConfigurations = () => {
  const promise = _fetch({ pageSize: 0 });

  promise.catch((error) => {
    UserNotification.error(
      translate('Fetching collector configurations failed with status: {error}', { error: error }),
      translate('Could not retrieve configurations'),
    );
  });

  return promise;
};

export const fetchConfigurationsPaginated = ({
  query = '',
  page = 1,
  pageSize = 10,
}: {
  query?: string;
  page?: number;
  pageSize?: number;
}) => {
  const promise = _fetch({ query, page, pageSize });

  promise.catch((error) => {
    UserNotification.error(
      translate('Fetching collector configurations failed with status: {error}', { error: error }),
      translate('Could not retrieve configurations'),
    );
  });

  return promise;
};

export const fetchConfiguration = (configurationId: string): Promise<Configuration> => {
  const promise = SidecarConfigurations.getConfigurations(configurationId);

  promise.catch((error) => {
    let errorMessage = translate('Fetching Configuration failed with status: {error}', { error });

    if (error.status === 404) {
      errorMessage = translate(
        'Unable to find a Configuration with ID <{configurationId}>, please ensure it was not deleted.',
        { configurationId },
      );
    }

    UserNotification.error(errorMessage, translate('Could not retrieve Configuration'));
  });

  return promise;
};

export const fetchConfigurationSidecars = (configurationId: string): Promise<ConfigurationSidecarsResponse> => {
  const promise = SidecarConfigurations.getConfigurationSidecars(configurationId);

  promise.catch((error) => {
    let errorMessage = translate('Fetching Configuration failed with status: {error}', { error });

    if (error.status === 404) {
      errorMessage = translate(
        'Unable to find a Configuration with ID <{configurationId}>, please ensure it was not deleted.',
        { configurationId },
      );
    }

    UserNotification.error(errorMessage, translate('Could not retrieve Configuration'));
  });

  return promise;
};

export const renderConfigurationPreview = (template: string): Promise<{ preview: string }> => {
  const promise = SidecarConfigurations.renderConfiguration({ template });

  promise.catch((error) => {
    UserNotification.error(
      translate('Fetching configuration preview failed with status: {error}', { error: error }),
      translate('Could not retrieve preview'),
    );
  });

  return promise;
};

export const createConfiguration = (configuration: Configuration): Promise<unknown> => {
  const promise = SidecarConfigurations.createConfiguration(configuration);

  promise.then(
    () => UserNotification.success('', translate('Configuration successfully created')),
    (error) => {
      UserNotification.error(
        error.status === 400
          ? error.responseMessage
          : translate('Creating configuration failed with status: {error}', { error: error.message }),
        translate('Could not save configuration'),
      );
    },
  );

  return promise;
};

export const updateConfiguration = (configuration: Configuration): Promise<unknown> => {
  const promise = SidecarConfigurations.updateConfiguration(configuration.id, configuration);

  promise.then(
    () => UserNotification.success('', translate('Configuration successfully updated')),
    (error) => {
      UserNotification.error(
        translate('Updating Configuration failed: {error}', {
          error: error.status === 400 ? error.responseMessage : error.message,
        }),
        translate('Could not update Configuration {name}', { name: configuration.name }),
      );
    },
  );

  return promise;
};

export const copyConfiguration = (configurationId: string, name: string): Promise<unknown> => {
  const promise = SidecarConfigurations.copyConfiguration(configurationId, name);

  promise.then(
    () => UserNotification.success('', translate('Configuration "{name}" successfully copied', { name: name })),
    (error) => {
      UserNotification.error(
        translate('Saving configuration "{name}" failed with status: {error}', { name: name, error: error.message }),
        translate('Could not save Configuration'),
      );
    },
  );

  return promise;
};

export const deleteConfiguration = (configuration: ConfigurationSummary): Promise<unknown> => {
  const promise = SidecarConfigurations.deleteConfiguration(configuration.id);

  promise.then(
    () =>
      UserNotification.success(
        '',
        translate('Configuration "{name}" successfully deleted', { name: configuration.name }),
      ),
    (error) => {
      UserNotification.error(
        translate('Deleting Configuration failed: {error}', {
          error: error.status === 400 ? error.responseMessage : error.message,
        }),
        translate('Could not delete Configuration {name}', { name: configuration.name }),
      );
    },
  );

  return promise;
};

export const validateConfiguration = (
  configuration: Partial<Configuration>,
): Promise<{ errors: { name: string[] }; failed: boolean }> => {
  const payload = {
    name: ' ',
    collector_id: ' ',
    color: ' ',
    template: ' ',
  };

  merge(payload, configuration);

  const promise = fetch('POST', URLUtils.qualifyUrl(`${SOURCE_URL}/configurations/validate`), payload);

  promise.then(
    (response) => response,
    (error) =>
      UserNotification.error(
        translate('Validating configuration "{name}" failed with status: {error}', {
          name: payload.name,
          error: error.message,
        }),
        translate('Could not validate configuration'),
      ),
  );

  return promise;
};

export const useAllCollectorConfigurations = () =>
  useQuery({
    queryKey: [...COLLECTOR_CONFIGURATIONS_QUERY_KEY, 'all'],
    queryFn: fetchAllConfigurations,
    select: (response) => response.configurations,
  });

export const useCollectorConfigurationsPaginated = ({
  query = '',
  page = 1,
  pageSize = 10,
}: {
  query?: string;
  page?: number;
  pageSize?: number;
}) =>
  useQuery({
    queryKey: [...COLLECTOR_CONFIGURATIONS_QUERY_KEY, 'paginated', { query, page, pageSize }],
    queryFn: () => fetchConfigurationsPaginated({ query, page, pageSize }),
    select: (response): PaginatedConfigurationsState => ({
      paginatedConfigurations: response.configurations,
      query: response.query,
      pagination: {
        page: response.pagination.page,
        pageSize: response.pagination.per_page,
        total: response.pagination.total,
      },
      total: response.total,
    }),
  });
