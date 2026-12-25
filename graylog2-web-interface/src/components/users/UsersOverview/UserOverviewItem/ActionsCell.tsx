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
import styled from 'styled-components';

import useCurrentUser from 'hooks/useCurrentUser';
import { ConfirmDialog, LinkContainer, OverlayTrigger, IfPermitted } from 'components/common';
import type UserOverview from 'logic/users/UserOverview';
import UsersDomain from 'domainActions/users/UsersDomain';
import Routes from 'routing/Routes';
import { Button, MenuItem, ButtonToolbar, DeleteMenuItem } from 'components/bootstrap';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import { MoreActions } from 'components/common/EntityDataTable';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type Props = {
  user: UserOverview;
  onDeleted?: () => void;
  onStatusChange?: () => void;
};

const ActionsWrapper = styled(ButtonToolbar)`
  display: flex;
  justify-content: flex-end;
`;

const EditTokensAction = ({
  user: { fullName, id },
  wrapperComponent: WrapperComponent,
}: {
  user: UserOverview;
  wrapperComponent: React.ComponentType<any>;
}) => (
  <LinkContainer to={Routes.SYSTEM.USERS.TOKENS.edit(id)}>
    <WrapperComponent
      id={`edit-tokens-${id}`}
      bsSize="xs"
      title={translate('Edit tokens of user {fullName}', { fullName })}>
      {translate('Edit tokens')}
    </WrapperComponent>
  </LinkContainer>
);

const ReadOnlyActions = ({ user }: { user: UserOverview }) => {
  const { t } = useTranslation();
  const tooltip = <>{t('System users can only be modified in the server configuration file.')}</>;

  return (
    <>
      <OverlayTrigger placement="left" overlay={tooltip} trigger={['hover']}>
        <Button bsSize="xs" bsStyle="info" disabled>
          {t('System user')}
        </Button>
      </OverlayTrigger>
      <EditTokensAction user={user} wrapperComponent={Button} />
    </>
  );
};

const EditActions = ({
  user,
  user: { username, id, fullName, accountStatus, external, readOnly },
  onDeleted,
  onStatusChange,
}: {
  user: UserOverview;
  onDeleted: () => void;
  onStatusChange: () => void;
}) => {
  const currentUser = useCurrentUser();
  const sendTelemetry = useSendTelemetry();

  const [showDisableDialog, setShowDisableDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const _toggleStatus = () => {
    if (accountStatus === 'enabled') {
      sendTelemetry(TELEMETRY_EVENT_TYPE.USERS.USER_DISABLED, {
        app_action_value: 'user-item-disable',
      });

      setShowDisableDialog(true);

      return;
    }

    UsersDomain.setStatus(id, 'enabled').then(() => onStatusChange());

    sendTelemetry(TELEMETRY_EVENT_TYPE.USERS.USER_ENABLED, {
      app_action_value: 'user-item-enable',
    });
  };

  const _disableUser = () => {
    setShowDisableDialog(false);
    UsersDomain.setStatus(id, 'disabled').then(() => onStatusChange());
  };

  const _deleteUser = () => {
    sendTelemetry(TELEMETRY_EVENT_TYPE.USERS.USER_DELETED, {
      app_action_value: 'user-item-delete',
    });

    setShowDeleteDialog(true);
  };

  const _deleteUserConfirmed = () => {
    setShowDeleteDialog(false);
    UsersDomain.delete(id, fullName).then(() => onDeleted());
  };

  const showEnableDisable = !external && !readOnly && currentUser?.id !== id;

  return (
    <>
      <IfPermitted permissions={[`users:edit:${username}`]}>
        <LinkContainer to={Routes.SYSTEM.USERS.edit(id)}>
          <Button id={`edit-user-${id}`} bsSize="xs" title={translate('Edit user {fullName}', { fullName })}>
            {translate('Edit')}
          </Button>
        </LinkContainer>
      </IfPermitted>
      <MoreActions>
        <IfPermitted permissions={[`users:tokenlist:${username}`]}>
          <EditTokensAction user={user} wrapperComponent={MenuItem} />
        </IfPermitted>
        <IfPermitted permissions={[`users:edit:${username}`]}>
          {showEnableDisable && (
            <MenuItem
              id={`set-status-user-${id}`}
              onClick={_toggleStatus}
              title={translate('Set new account status for {fullName}', { fullName })}>
              {translate(accountStatus === 'enabled' ? 'Disable' : 'Enable')}
            </MenuItem>
          )}
          <DeleteMenuItem
            id={`delete-user-${id}`}
            title={translate('Delete user {name}', { name: fullName })}
            onClick={_deleteUser}
          />
        </IfPermitted>
      </MoreActions>
      {showDisableDialog && (
        <ConfirmDialog
          title={translate('Disable user')}
          show
          btnConfirmStyle="danger"
          onConfirm={_disableUser}
          onCancel={() => setShowDisableDialog(false)}>
          {translate('Do you really want to disable user {name}? All current sessions will be terminated.', {
            name: fullName,
          })}
        </ConfirmDialog>
      )}
      {showDeleteDialog && (
        <ConfirmDialog
          title={translate('Delete user')}
          show
          btnConfirmStyle="danger"
          onConfirm={_deleteUserConfirmed}
          onCancel={() => setShowDeleteDialog(false)}>
          {translate('Do you really want to delete user {name}?', { name: fullName })}
        </ConfirmDialog>
      )}
    </>
  );
};

const ActionsCell = ({ user, onDeleted = () => {}, onStatusChange = () => {} }: Props) => (
  <td>
    <ActionsWrapper>
      {user.readOnly ? (
        <ReadOnlyActions user={user} />
      ) : (
        <EditActions user={user} onDeleted={onDeleted} onStatusChange={onStatusChange} />
      )}
    </ActionsWrapper>
  </td>
);

export default ActionsCell;
