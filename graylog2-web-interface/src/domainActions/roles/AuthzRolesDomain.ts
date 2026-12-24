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
  loadRole,
  deleteRole,
  addMembersToRole,
  removeMemberFromRole,
  loadUsersForRole,
  loadRolesForUser,
  loadRolesPaginated,
} from 'hooks/useAuthzRoles';
import { translate } from 'i18n/translate';

import notifyingAction from '../notifyingAction';

const load = notifyingAction({
  action: loadRole,
  error: (error, roleId) => ({
    message: translate('Loading role with id "{roleId}" failed with status: {error}', { roleId: roleId, error: error }),
  }),
  notFoundRedirect: true,
});

const deleteAction = notifyingAction({
  action: (roleId: string, _roleName: string) => deleteRole(roleId),
  success: (_roleId, roleName) => ({
    message: translate('Role "{roleName}" was deleted successfully', { roleName: roleName }),
  }),
  error: (error, _roleId, roleName) => ({
    message: translate('Deleting role "{roleName}" failed with status: {error}', { roleName: roleName, error: error }),
  }),
});

const addMembers = notifyingAction({
  action: addMembersToRole,
  success: (_roleId, usernames) => ({
    message: translate('Users:"{usernames}" were assigned successfully', { usernames: usernames.join(', ') }),
  }),
  error: (error, _roleId, usernames) => ({
    message: translate('Assigning users "{usernames}" failed with status: {error}', {
      usernames: usernames.join(', '),
      error: error,
    }),
  }),
});

const removeMember = notifyingAction({
  action: removeMemberFromRole,
  success: (_roleId, username) => ({
    message: translate('User "{username}" was unassigned successfully', { username: username }),
  }),
  error: (error, _roleId, username) => ({
    message: translate('Unassign user "{username}" failed with status: {error}', { username: username, error: error }),
  }),
});

const loadUsersForRoleAction = notifyingAction({
  action: (roleId: string, _roleName: string, pagination) => loadUsersForRole(roleId, pagination),
  error: (error, _roleId, roleName) => ({
    message: translate('Loading users for role "{roleName}" failed with status: {error}', {
      roleName: roleName,
      error: error,
    }),
  }),
});

const loadRolesForUserAction = notifyingAction({
  action: loadRolesForUser,
  error: (error, username) => ({
    message: translate('Loading roles for user "{username}" failed with status: {error}', {
      username: username,
      error: error,
    }),
  }),
});

const loadRolesPaginatedAction = notifyingAction({
  action: loadRolesPaginated,
  error: (error) => ({
    message: translate('Loading roles failed with status: {error}', { error: error }),
  }),
});

export default {
  load,
  delete: deleteAction,
  addMembers,
  removeMember,
  loadUsersForRole: loadUsersForRoleAction,
  loadRolesForUser: loadRolesForUserAction,
  loadRolesPaginated: loadRolesPaginatedAction,
};
