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
import * as React from 'react';
import { useState } from 'react';
import type * as Immutable from 'immutable';
import styled from 'styled-components';
import { useQueryClient } from '@tanstack/react-query';

import { ConfirmDialog, LinkContainer, Link, TextOverflowEllipsis } from 'components/common';
import StringUtils from 'util/StringUtils';
import Routes from 'routing/Routes';
import type Role from 'logic/roles/Role';
import AuthenticationDomain from 'domainActions/authentication/AuthenticationDomain';
import { AUTHENTICATION_QUERY_KEY } from 'hooks/useAuthentication';
import type AuthenticationBackend from 'logic/authentication/AuthenticationBackend';
import { Button, ButtonToolbar } from 'components/bootstrap';
import { translate } from 'i18n/translate';

type Props = {
  authenticationBackend: AuthenticationBackend;
  isActive: boolean;
  roles: Immutable.List<Role>;
};

const StyledButtonToolbar = styled(ButtonToolbar)`
  display: flex;
  justify-content: flex-end;
`;

const DescriptionCell = styled.td`
  max-width: 300px;
`;

const rolesList = (defaultRolesIds: Immutable.List<string>, roles: Immutable.List<Role>) => {
  const defaultRolesNames = defaultRolesIds.map(
    (roleId) => roles.find((role) => role.id === roleId)?.name ?? 'Role not found',
  );

  return defaultRolesNames.join(', ');
};

const EditButton = ({ authenticationBackend }: { authenticationBackend: AuthenticationBackend }) => {
  const link = Routes.SYSTEM.AUTHENTICATION.BACKENDS.edit(authenticationBackend.id);

  return (
    <LinkContainer to={link}>
      <Button bsSize="xs" type="button">
        {translate('Edit')}
      </Button>
    </LinkContainer>
  );
};

const confirmMessage = (authBackendTitle: string, actionName: 'activate' | 'deactivate' | 'delete') => {
  const title = StringUtils.truncateWithEllipses(authBackendTitle, 30);

  switch (actionName) {
    case 'activate':
      return translate('Do you really want to activate the authentication service "{title}"?', { title });
    case 'deactivate':
      return translate('Do you really want to deactivate the authentication service "{title}"?', { title });
    default:
      return translate('Do you really want to delete the authentication service "{title}"?', { title });
  }
};

const ActionsCell = ({
  isActive,
  authenticationBackend,
}: {
  authenticationBackend: AuthenticationBackend;
  isActive: boolean;
}) => {
  const { title, id } = authenticationBackend;
  const [pendingAction, setPendingAction] = useState<'activate' | 'deactivate' | 'delete' | undefined>(undefined);
  const pendingActionDialogTitle = {
    activate: translate('Activate authentication service'),
    deactivate: translate('Deactivate authentication service'),
    delete: translate('Delete authentication service'),
  };
  const queryClient = useQueryClient();
  const _setActiveBackend = (backendId) =>
    AuthenticationDomain.setActiveBackend(backendId, title).then(() =>
      queryClient.invalidateQueries({ queryKey: AUTHENTICATION_QUERY_KEY }),
    );

  const _deactivateBackend = () => setPendingAction('deactivate');

  const _activateBackend = () => setPendingAction('activate');

  const _deleteBackend = () => setPendingAction('delete');

  const _runPendingAction = () => {
    const action = pendingAction;

    setPendingAction(undefined);
    if (action === 'deactivate') {
      _setActiveBackend(null);
    } else if (action === 'activate') {
      _setActiveBackend(id);
    } else if (action === 'delete') {
      AuthenticationDomain.delete(id, title).then(() =>
        queryClient.invalidateQueries({ queryKey: AUTHENTICATION_QUERY_KEY }),
      );
    }
  };

  return (
    <td className="limited">
      <StyledButtonToolbar>
        {isActive ? (
          <>
            <EditButton authenticationBackend={authenticationBackend} />
            <Button onClick={_deactivateBackend} bsStyle="warning" bsSize="xs" type="button">
              {translate('Deactivate')}
            </Button>
          </>
        ) : (
          <>
            <EditButton authenticationBackend={authenticationBackend} />
            <Button onClick={_activateBackend} bsStyle="warning" bsSize="xs" type="button">
              {translate('Activate')}
            </Button>
            <Button onClick={_deleteBackend} bsStyle="danger" bsSize="xs" type="button">
              {translate('Delete')}
            </Button>
          </>
        )}
      </StyledButtonToolbar>
      {pendingAction && (
        <ConfirmDialog
          title={pendingActionDialogTitle[pendingAction]}
          show
          btnConfirmStyle={pendingAction === 'delete' ? 'danger' : 'primary'}
          onConfirm={_runPendingAction}
          onCancel={() => setPendingAction(undefined)}>
          {confirmMessage(title, pendingAction)}
        </ConfirmDialog>
      )}
    </td>
  );
};

const BackendsOverviewItem = ({ authenticationBackend, isActive, roles }: Props) => {
  const { title, description, defaultRoles, id } = authenticationBackend;
  const detailsLink = isActive
    ? Routes.SYSTEM.AUTHENTICATION.BACKENDS.ACTIVE
    : Routes.SYSTEM.AUTHENTICATION.BACKENDS.show(id);

  return (
    <tr key={id} className={isActive ? 'active' : ''}>
      <td className="limited">
        <Link to={detailsLink}>{title}</Link>
      </td>
      <DescriptionCell>
        <TextOverflowEllipsis>{description}</TextOverflowEllipsis>
      </DescriptionCell>
      <td className="limited">{rolesList(defaultRoles, roles)}</td>
      <ActionsCell authenticationBackend={authenticationBackend} isActive={isActive} />
    </tr>
  );
};

export default BackendsOverviewItem;
