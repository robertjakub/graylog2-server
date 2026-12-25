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

import { translate } from 'i18n/translate';
import { ConfirmDialog, LinkContainer, IfPermitted, Spinner } from 'components/common';
import AuthzRolesDomain from 'domainActions/roles/AuthzRolesDomain';
import Routes from 'routing/Routes';
import type Role from 'logic/roles/Role';
import { Button } from 'components/bootstrap';
import useTranslation from 'i18n/useTranslation';

type Props = {
  readOnly: Role['readOnly'];
  roleId: Role['id'];
  roleName: Role['name'];
  onDeleted?: () => void;
};

const ActionsWrapper = styled.div`
  display: flex;
  justify-content: flex-end;
`;

const ActionsCell = ({ roleId, roleName, readOnly, onDeleted }: Props) => {
  const { t } = useTranslation();
  const [deleting, setDeleting] = useState(false);
  const [deleteRoleDialogMessage, setDeleteRoleDialogMessage] = useState<string | undefined>(undefined);

  const _deleteRole = () => {
    const getOneUser = { page: 1, perPage: 1, query: '' };

    setDeleting(true);
    AuthzRolesDomain.loadUsersForRole(roleId, roleName, getOneUser).then((paginatedUsers) => {
      setDeleting(false);

      let message = translate('Do you really want to delete role "{name}"?', { name: roleName });
      if (paginatedUsers.pagination.total >= 1) {
        message += `\n\n${translate('It is still assigned to {count, plural, one{# user} other{# users}}.', {
          count: paginatedUsers.pagination.total,
        })}`;
      }

      setDeleteRoleDialogMessage(message);
    });
  };

  const _deleteRoleConfirmed = () => {
    setDeleteRoleDialogMessage(undefined);
    AuthzRolesDomain.delete(roleId, roleName).then(() => {
      if (onDeleted) onDeleted();
    });
  };

  return (
    <td>
      <ActionsWrapper>
        <IfPermitted permissions={[`roles:edit:${roleName}`]}>
          <LinkContainer to={Routes.SYSTEM.AUTHZROLES.edit(encodeURIComponent(roleId))}>
            <Button
              id={`edit-role-${roleId}`}
              bsSize="xs"
              title={translate('Edit role {roleName}', { roleName })}
              type="button">
              {translate('Edit')}
            </Button>
          </LinkContainer>
        </IfPermitted>
        {!readOnly && (
          <IfPermitted permissions={[`roles:delete:${roleName}`]}>
            <>
              &nbsp;
              <Button
                id={`delete-role-${roleId}`}
                bsStyle="danger"
                bsSize="xs"
                title={translate('Delete role {roleName}', { roleName })}
                onClick={_deleteRole}
                type="button">
                {deleting ? <Spinner text={t('Deleting')} delay={0} /> : t('Delete')}
              </Button>
            </>
          </IfPermitted>
        )}
        {deleteRoleDialogMessage && (
          <ConfirmDialog
            title={translate('Delete role')}
            show
            btnConfirmStyle="danger"
            onConfirm={_deleteRoleConfirmed}
            onCancel={() => setDeleteRoleDialogMessage(undefined)}>
            {/* pre-line keeps the appended assignment notice as a visual line break */}
            <div style={{ whiteSpace: 'pre-line' }}>{deleteRoleDialogMessage}</div>
          </ConfirmDialog>
        )}
      </ActionsWrapper>
    </td>
  );
};

export default ActionsCell;
