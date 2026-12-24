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
import {
  createAuthBackend,
  loadAuthBackend,
  loadActiveAuthBackend,
  updateAuthBackend,
  deleteAuthBackend,
  testAuthConnection,
  testAuthLogin,
  setActiveAuthBackend,
  loadAuthBackendsPaginated,
  loadAuthBackendUsersPaginated,
  loadActiveAuthBackendType,
} from 'hooks/useAuthentication';
import { translate } from 'i18n/translate';

import notifyingAction from '../notifyingAction';

const create = notifyingAction({
  action: createAuthBackend,
  success: (authBackend) => ({
    message: translate('Authentication service "{title}" was created successfully', { title: authBackend.title }),
  }),
  error: (error, authBackend) => ({
    message: translate('Creating authentication service "{title}" failed with status: {error}', {
      title: authBackend.title,
      error: error,
    }),
  }),
});

const load = notifyingAction({
  action: loadAuthBackend,
  error: (error, authBackendId) => ({
    message: translate('Loading authentication service with id "{authBackendId}" failed with status: {error}', {
      authBackendId: authBackendId,
      error: error,
    }),
  }),
  notFoundRedirect: true,
});

const loadActive = notifyingAction({
  action: loadActiveAuthBackend,
  error: (error) => ({
    message: translate('Loading active authentication service failed with status: {error}', { error: error }),
  }),
});

const update = notifyingAction({
  action: updateAuthBackend,
  success: (_authBackendId, authBackend) => ({
    message: translate('Authentication service "{title}" was updated successfully', { title: authBackend.title }),
  }),
  error: (error, _authBackendId, authBackend) => ({
    message: translate('Updating authentication service "{title}" failed with status: {error}', {
      title: authBackend.title,
      error: error,
    }),
  }),
});

const deleteBackend = notifyingAction({
  action: (backendId: string, _authBackendTitle: string) => deleteAuthBackend(backendId),
  success: (_authBackendId, authBackendTitle) => ({
    message: translate('Authentication service "{authBackendTitle}" was deleted successfully', { authBackendTitle }),
  }),
  error: (error, _authBackendId, authBackendTitle) => ({
    message: translate('Deleting authentication service "{authBackendTitle}" failed with status: {error}', {
      authBackendTitle: authBackendTitle,
      error: error,
    }),
  }),
});

const testConnection = notifyingAction({
  action: testAuthConnection,
  error: (error) => ({
    message: translate('Connection test failed with status: {error}', { error: error }),
  }),
});

const testLogin = notifyingAction({
  action: testAuthLogin,
  error: (error) => ({
    message: translate('Login test failed with status: {error}', { error: error }),
  }),
});

const setActiveBackend = notifyingAction({
  action: (backendId: string, _authBackendTitle: string) => setActiveAuthBackend(backendId),
  success: (authBackendId, authBackendTitle) => ({
    message: authBackendId
      ? translate('Authentication service "{authBackendTitle}" was activated successfully', { authBackendTitle })
      : translate('Authentication service "{authBackendTitle}" was deactivated successfully', { authBackendTitle }),
  }),
  error: (error, _authBackendId, authBackendTitle) => ({
    message: translate('Activating authentication service "{authBackendTitle}" failed with status: {error}', {
      authBackendTitle: authBackendTitle,
      error: error,
    }),
  }),
});

const loadBackendsPaginated = notifyingAction({
  action: loadAuthBackendsPaginated,
  error: (error) => ({
    message: translate('Loading authentication services failed with status: {error}', { error: error }),
  }),
});

const loadUsersPaginated = notifyingAction({
  action: loadAuthBackendUsersPaginated,
  error: (authBackendId, error) => ({
    message: translate(
      'Loading synchronized users for authentication service with id "{authBackendId}" failed with status: {error}',
      { authBackendId: authBackendId, error: error },
    ),
  }),
});

const loadActiveBackendType = notifyingAction({
  action: loadActiveAuthBackendType,
  error: (error) => ({
    message: translate('Loading active authentication service type failed with status: {error}', { error: error }),
  }),
});

export default {
  create,
  update,
  load,
  loadActive,
  delete: deleteBackend,
  testConnection,
  testLogin,
  setActiveBackend,
  loadBackendsPaginated,
  loadUsersPaginated,
  loadActiveBackendType,
};
