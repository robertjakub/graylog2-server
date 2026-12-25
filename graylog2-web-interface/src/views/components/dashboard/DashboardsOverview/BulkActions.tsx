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
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { Views } from '@graylog/server-api';

import { ConfirmDialog } from 'components/common';
import BulkActionsDropdown from 'components/common/EntityDataTable/BulkActionsDropdown';
import UserNotification from 'util/UserNotification';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import usePluggableBulkActions from 'hooks/usePluggableBulkActions';
import { DeleteMenuItem } from 'components/bootstrap';
import useTranslation from 'i18n/useTranslation';

const BulkActions = () => {
  const { t } = useTranslation();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const { pluggableBulkActions, pluggableBulkActionModals } = usePluggableBulkActions(
    'views.components.dashboardBulkActions',
  );
  const selectedItemsAmount = selectedEntities?.length;

  const onDelete = useCallback(() => {
    setShowDeleteDialog(true);
  }, []);

  const _deleteDashboards = useCallback(() => {
    setShowDeleteDialog(false);
    Views.bulkDelete({ entity_ids: selectedEntities })
        .then(({ failures }) => {
          if (failures?.length) {
            const notDeletedDashboardIds = failures.map(({ entity_id }) => entity_id);
            setSelectedEntities(notDeletedDashboardIds);
            UserNotification.error(
              t(
                '{failedCount} out of {count, plural, one{# selected dashboard} other{# selected dashboards}} could not be deleted.',
                {
                  failedCount: notDeletedDashboardIds.length,
                  count: selectedItemsAmount,
                },
              ),
            );
          } else {
            setSelectedEntities([]);
            UserNotification.success(
              t(
                '{count, plural, one{# dashboard was deleted successfully.} other{# dashboards were deleted successfully.}}',
                {
                  count: selectedItemsAmount,
                },
              ),
              t('Success'),
            );
          }
        })
        .catch((error) => {
          UserNotification.error(t('An error occurred while deleting dashboards. {error}', { error }));
        })
        .finally(() => {
          queryClient.invalidateQueries({
            queryKey: ['dashboards', 'overview'],
          });
        });
  }, [queryClient, selectedItemsAmount, selectedEntities, setSelectedEntities, t]);

  return (
    <>
      <BulkActionsDropdown>
        {pluggableBulkActions}
        <DeleteMenuItem onSelect={onDelete} />
      </BulkActionsDropdown>
      {showDeleteDialog && (
        <ConfirmDialog
          title={t('Delete dashboards')}
          show
          btnConfirmStyle="danger"
          btnConfirmText={t('Delete')}
          onConfirm={_deleteDashboards}
          onCancel={() => setShowDeleteDialog(false)}>
          {t(
            '{count, plural, one{Do you really want to remove # dashboard?} other{Do you really want to remove # dashboards?}}',
            {
              count: selectedItemsAmount,
            },
          )}
        </ConfirmDialog>
      )}
      {pluggableBulkActionModals}
    </>
  );
};

export default BulkActions;
