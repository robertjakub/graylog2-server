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
import React, { useState, useCallback, useRef } from 'react';
import { PluginStore } from 'graylog-web-plugin/plugin';

import UserNotification from 'util/UserNotification';
import { translate } from 'i18n/translate';
import { ConfirmDialog, ShareButton } from 'components/common';
import { MenuItem, DeleteMenuItem } from 'components/bootstrap';
import type View from 'views/logic/views/View';
import EntityShareModal from 'components/permissions/EntityShareModal';
import iterateConfirmationHooks from 'views/hooks/IterateConfirmationHooks';
import usePaginationQueryParameter from 'hooks/usePaginationQueryParameter';
import usePluginEntities from 'hooks/usePluginEntities';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import type FetchError from 'logic/errors/FetchError';
import usePermissions from 'hooks/usePermissions';
import useGetPermissionsByScope from 'hooks/useScopePermissions';
import { MoreActions } from 'components/common/EntityDataTable';
import { useTableFetchContext } from 'components/common/PaginatedEntityTable';
import { deleteView } from 'views/api/views';

const _extractErrorMessage = (error: FetchError) =>
  error && error.additional && error.additional.body && error.additional.body.message
    ? error.additional.body.message
    : error;

type Props = {
  dashboard: View;
  hideDelete?: boolean;
  hideShare?: boolean;
};

const usePluggableDashboardActions = (dashboard: View) => {
  const modalRefs = useRef({});
  const pluggableActions = usePluginEntities('views.components.dashboardActions');

  const availableActions = pluggableActions.filter((action) => (action.useCondition ? !!action.useCondition() : true));
  const actions = availableActions.map(({ component: PluggableDashboardAction, key }) => (
    <PluggableDashboardAction
      key={`dashboard-action-${key}`}
      dashboard={dashboard}
      modalRef={() => modalRefs.current[key]}
    />
  ));

  const actionModals = availableActions
    .filter(({ modal }) => !!modal)
    .map(({ modal: ActionModal, key }) => (
      <ActionModal
        key={`dashboard-action-modal-${key}`}
        dashboard={dashboard}
        ref={(r) => {
          modalRefs.current[key] = r;
        }}
      />
    ));

  return { actions, actionModals };
};

const DashboardDeleteAction = ({
  dashboard,
  refetchDashboards,
  hideDelete = false,
  requestDeleteConfirmation,
}: {
  dashboard: View;
  refetchDashboards: () => void;
  hideDelete?: boolean;
  requestDeleteConfirmation: (view: View) => Promise<boolean>;
}) => {
  const { deselectEntity } = useSelectedEntities();
  const paginationQueryParameter = usePaginationQueryParameter();

  const onDashboardDelete = useCallback(async () => {
    const pluginDashboardDeletionHooks = PluginStore.exports('views.hooks.confirmDeletingDashboard');

    const result = await iterateConfirmationHooks(
      [...pluginDashboardDeletionHooks, requestDeleteConfirmation],
      dashboard,
    );

    if (result) {
      deleteView(dashboard)
        .then(() => {
          UserNotification.success(
            translate('Deleting dashboard "{title}" was successful!', { title: dashboard.title }),
            translate('Success!'),
          );
          deselectEntity(dashboard.id);
          refetchDashboards();
          paginationQueryParameter.resetPage();
        })
        .catch((error) => {
          UserNotification.error(
            translate('Deleting dashboard failed: {error}', { error: _extractErrorMessage(error) }),
            translate('Error!'),
          );
        });
    }
  }, [dashboard, deselectEntity, refetchDashboards, paginationQueryParameter, requestDeleteConfirmation]);

  return hideDelete ? null : <DeleteMenuItem onClick={onDashboardDelete} />;
};

const DashboardActions = ({ dashboard, hideDelete = false, hideShare = false }: Props) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const deleteResolveRef = useRef<((confirmed: boolean) => void) | undefined>(undefined);

  // The default deletion ask lives here, outside MoreActions (which unmounts
  // its children when the menu closes); the hook chain gets a promise the
  // dialog settles (confirm deletes, cancel aborts).
  const _requestDeleteConfirmation = useCallback(
    (_view: View) =>
      new Promise<boolean>((resolve) => {
        deleteResolveRef.current = resolve;
        setShowDeleteDialog(true);
      }),
    [],
  );
  const { actions: pluggableActions, actionModals: pluggableActionModals } = usePluggableDashboardActions(dashboard);
  const { isAnyPermitted } = usePermissions();
  const { refetch } = useTableFetchContext();
  const { scopePermissions } = useGetPermissionsByScope({ _scope: dashboard.scope });
  const hideDeleteAction = hideDelete || !scopePermissions?.is_mutable;

  const moreActions = [
    pluggableActions.length ? pluggableActions : null,
    pluggableActions.length && !hideDeleteAction ? <MenuItem divider key="divider" /> : null,
    scopePermissions?.is_mutable && isAnyPermitted([`view:delete:${dashboard.id}`, 'view:delete']) ? (
      <DashboardDeleteAction
        dashboard={dashboard}
        refetchDashboards={refetch}
        key="delete-action"
        hideDelete={hideDelete}
        requestDeleteConfirmation={_requestDeleteConfirmation}
      />
    ) : null,
  ].filter(Boolean);

  return (
    <>
      {hideShare || (
        <ShareButton
          bsSize="xsmall"
          entityId={dashboard.id}
          entityType="dashboard"
          onClick={() => setShowShareModal(true)}
        />
      )}
      <MoreActions>{moreActions}</MoreActions>
      {showDeleteDialog && (
        <ConfirmDialog
          title={translate('Delete dashboard')}
          show
          btnConfirmStyle="danger"
          onConfirm={() => {
            deleteResolveRef.current?.(true);
            setShowDeleteDialog(false);
          }}
          onCancel={() => {
            deleteResolveRef.current?.(false);
            setShowDeleteDialog(false);
          }}>
          {translate('Are you sure you want to delete "{title}"?', { title: dashboard.title })}
        </ConfirmDialog>
      )}

      {showShareModal && (
        <EntityShareModal
          entityId={dashboard.id}
          entityType="dashboard"
          description={
            dashboard.type === 'DASHBOARD'
              ? translate('Search for a User or Team to add as collaborator on this dashboard.')
              : translate('Search for a User or Team to add as collaborator on this search.')
          }
          entityTitle={dashboard.title}
          onClose={() => setShowShareModal(false)}
        />
      )}
      {pluggableActionModals}
    </>
  );
};

export default DashboardActions;
