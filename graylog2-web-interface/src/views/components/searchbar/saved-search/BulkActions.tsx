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

import { DeleteMenuItem } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import UserNotification from 'util/UserNotification';
import BulkActionsDropdown from 'components/common/EntityDataTable/BulkActionsDropdown';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import usePluggableBulkActions from 'hooks/usePluggableBulkActions';
import useTranslation from 'i18n/useTranslation';

const BulkActions = () => {
  const queryClient = useQueryClient();
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const { pluggableBulkActions, pluggableBulkActionModals } = usePluggableBulkActions(
    'views.components.savedSearchBulkActions',
  );
  const selectedItemsAmount = selectedEntities?.length;
  const { t } = useTranslation();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const onDelete = useCallback(() => {
    setShowDeleteDialog(true);
  }, []);

  const _deleteSavedSearches = useCallback(() => {
    setShowDeleteDialog(false);
    Views.bulkDelete({ entity_ids: selectedEntities })
        .then(({ failures }) => {
          if (failures?.length) {
            const notDeletedSavedSearchIds = failures.map(({ entity_id }) => entity_id);
            setSelectedEntities(notDeletedSavedSearchIds);
            UserNotification.error(
              t(
                '{failed} out of {total} selected {total, plural, one{saved search} other{saved searches}} could not be deleted.',
                { failed: notDeletedSavedSearchIds.length, total: selectedItemsAmount ?? 0 },
              ),
            );
          } else {
            setSelectedEntities([]);
            UserNotification.success(
              t(
                '{total} {total, plural, one{saved search} other{saved searches}} {total, plural, one{was} other{were}} deleted successfully.',
                { total: selectedItemsAmount ?? 0 },
              ),
              t('Success'),
            );
          }
        })
        .catch((error) => {
          UserNotification.error(t('An error occurred while deleting saved searches. {error}', { error: `${error}` }));
        })
        .finally(() => {
          queryClient.invalidateQueries({
            queryKey: ['saved-searches', 'overview'],
          });
        });
  }, [queryClient, selectedItemsAmount, selectedEntities, setSelectedEntities, t]);

  return (
    <>
      <BulkActionsDropdown>
        {pluggableBulkActions}
        <DeleteMenuItem onSelect={onDelete}>{t('Delete')}</DeleteMenuItem>
      </BulkActionsDropdown>
      {showDeleteDialog && (
        <ConfirmDialog
          title={t('Delete saved searches')}
          show
          btnConfirmStyle="danger"
          btnConfirmText={t('Delete')}
          onConfirm={_deleteSavedSearches}
          onCancel={() => setShowDeleteDialog(false)}>
          {t('Do you really want to remove {count, plural, one{# saved search} other{# saved searches}}?', {
            count: selectedItemsAmount ?? 0,
          })}
        </ConfirmDialog>
      )}
      {pluggableBulkActionModals}
    </>
  );
};

export default BulkActions;
