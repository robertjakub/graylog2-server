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
import type { UserUpdate } from 'hooks/useUsers';
import {
  createUser,
  loadUser,
  loadUserByUsername,
  updateUser,
  deleteUser,
  changeUserPassword,
  createUserToken,
  loadUserTokens,
  deleteUserToken,
  loadUsersPaginated,
  setUserStatus,
} from 'hooks/useUsers';
import { translate } from 'i18n/translate';

import notifyingAction from '../notifyingAction';

const create = notifyingAction({
  action: createUser,
  success: (user) => ({
    message: translate('User "{first_name} {last_name}" was created successfully', {
      first_name: user?.first_name,
      last_name: user?.last_name,
    }),
  }),
  error: (error, user) => ({
    message: translate('Creating user "{first_name} {last_name}" failed with status: {error}', {
      first_name: user?.first_name,
      last_name: user?.last_name,
      error: error,
    }),
  }),
});

const load = notifyingAction({
  action: loadUser,
  error: (error, userId) => ({
    message: translate('Loading user with id "{userId}" failed with status: {error}', { userId: userId, error: error }),
  }),
  notFoundRedirect: true,
});

const loadByUsername = notifyingAction({
  action: loadUserByUsername,
  error: (error, username) => ({
    message: translate('Loading user with username "{username}" failed with status: {error}', {
      username: username,
      error: error,
    }),
  }),
  notFoundRedirect: true,
});

const update = notifyingAction({
  action: (userId: string, request: UserUpdate, _fullName: string) => updateUser(userId, request),
  success: (_userId, _payload, fullName) => ({
    message: translate('User "{fullName}" was updated successfully', { fullName: fullName }),
  }),
  error: (error, _userId, _payload, fullName) => ({
    message: translate('Updating user "{fullName}" failed with status: {error}', { fullName: fullName, error: error }),
  }),
});

const deleteAction = notifyingAction({
  action: (userId: string, _fullName: string) => deleteUser(userId),
  success: (_userId, fullName) => ({
    message: translate('User "{fullName}" was deleted successfully', { fullName: fullName }),
  }),
  error: (error, _userId, fullName) => ({
    message: translate('Deleting user "{fullName}" failed with status: {error}', { fullName: fullName, error: error }),
  }),
});

const changePassword = notifyingAction({
  action: changeUserPassword,
  success: () => ({
    message: translate('Password was changed successfully'),
  }),
  error: (error, userId) => ({
    message: translate('Changing password for user with id "{userId}" failed with status: {error}', {
      userId: userId,
      error: error,
    }),
  }),
});

const createToken = notifyingAction({
  action: createUserToken,
  success: (_userId, tokenName) => ({
    message: translate('Token "{tokenName}" created successfully', { tokenName: tokenName }),
  }),
  error: (error, userId, tokenName) => ({
    message: translate('Creating token "{tokenName}" for user with id "{userId}" failed with status: {error}', {
      tokenName: tokenName,
      userId: userId,
      error: error,
    }),
  }),
});

const loadTokens = notifyingAction({
  action: loadUserTokens,
  error: (error, userId) => ({
    message: translate('Loading tokens for user with id "{userId}" failed with status: {error}', {
      userId: userId,
      error: error,
    }),
  }),
});

const deleteToken = notifyingAction({
  action: (userId: string, tokenId: string, _tokenName: string) => deleteUserToken(userId, tokenId),
  success: (_userId, _tokenId, tokenName) => ({
    message: translate('Token "{tokenName}" deleted successfully', { tokenName: tokenName }),
  }),
  error: (error, userId, _tokenId, tokenName) => ({
    message: translate('Deleting token "{tokenName}" for user with id "{userId}" failed with status: {error}', {
      tokenName: tokenName,
      userId: userId,
      error: error,
    }),
  }),
});

const loadUsersPaginatedAction = notifyingAction({
  action: loadUsersPaginated,
  error: (error) => ({
    message: translate('Loading users failed with status: {error}', { error: error }),
  }),
});

const setStatus = notifyingAction({
  action: setUserStatus,
  success: (userId, accountStatus) => ({
    message: translate('User "{userId}" was set to {accountStatus}', { userId: userId, accountStatus: accountStatus }),
  }),
  error: (error, userId, accountStatus) => ({
    message: translate('Updating user ("{userId}") to {accountStatus} failed with status: {error}', {
      userId: userId,
      accountStatus: accountStatus,
      error: error,
    }),
  }),
});

export default {
  create,
  load,
  loadByUsername,
  update,
  delete: deleteAction,
  changePassword,
  createToken,
  loadTokens,
  deleteToken,
  loadUsersPaginated: loadUsersPaginatedAction,
  setStatus,
};
