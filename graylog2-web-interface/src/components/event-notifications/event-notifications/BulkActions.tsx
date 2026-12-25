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
import uniq from 'lodash/uniq';
import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { EventsNotifications } from '@graylog/server-api';

import type FetchError from 'logic/errors/FetchError';
import UserNotification from 'util/UserNotification';
import { DeleteMenuItem } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import useTranslation from 'i18n/useTranslation';
import BulkActionsDropdown from 'components/common/EntityDataTable/BulkActionsDropdown';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import { useTableFetchContext } from 'components/common/PaginatedEntityTable';
import { EVENT_NOTIFICATIONS_QUERY_KEY } from 'components/event-notifications/hooks/useEventNotifications';

const BulkActions = () => {
  const queryClient = useQueryClient();
  const sendTelemetry = useSendTelemetry('event-notification-bulk');
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const selectedItemsAmount = selectedEntities?.length;
  const { t } = useTranslation();
  const { refetch: refetchEventNotifications } = useTableFetchContext();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const onDelete = useCallback(() => {
    sendTelemetry(TELEMETRY_EVENT_TYPE.NOTIFICATIONS.BULK_ACTION_DELETE_CLICKED, {
      app_action_value: 'bulk-delete-button',
    });

    setShowDeleteDialog(true);
  }, [sendTelemetry]);

  const _deleteEventNotifications = useCallback(() => {
    setShowDeleteDialog(false);

    const deleteCalls = selectedEntities.map((notificationId) =>
        EventsNotifications.remove(notificationId).then(() => notificationId),
      );

      Promise.allSettled(deleteCalls).then((result) => {
        const fulfilledRequests = result.filter((response) => response.status === 'fulfilled') as Array<{
          status: 'fulfilled';
          value: string;
        }>;
        const deletedNotificationIds = fulfilledRequests.map(({ value }) => value);
        const notDeletedNotificationIds = selectedEntities?.filter(
          (streamId) => !deletedNotificationIds.includes(streamId),
        );

        if (notDeletedNotificationIds.length) {
          const rejectedRequests = result.filter((response) => response.status === 'rejected') as Array<{
            status: 'rejected';
            reason: FetchError;
          }>;
          const errorMessages = uniq(rejectedRequests.map((request) => request.reason.responseMessage));

          if (notDeletedNotificationIds.length !== selectedEntities.length) {
            queryClient.invalidateQueries({
              queryKey: EVENT_NOTIFICATIONS_QUERY_KEY,
            });
            refetchEventNotifications();
          }

          UserNotification.error(
            t(
              '{failedCount} out of {count, plural, one{# selected event notification} other{# selected event notifications}} could not be deleted. Status: {status}',
              {
                failedCount: notDeletedNotificationIds.length,
                count: selectedEntities.length,
                status: errorMessages.join(),
              },
            ),
          );

          return;
        }

        queryClient.invalidateQueries({
          queryKey: EVENT_NOTIFICATIONS_QUERY_KEY,
        });
        setSelectedEntities(notDeletedNotificationIds);
        refetchEventNotifications();
        UserNotification.success(
          t(
            '{count, plural, one{# event notification was deleted successfully.} other{# event notifications were deleted successfully.}}',
            {
              count: selectedItemsAmount,
            },
          ),
          t('Success'),
        );
      });
  }, [
    selectedItemsAmount,
    t,
    selectedEntities,
    queryClient,
    setSelectedEntities,
    refetchEventNotifications,
  ]);

  return (
    <>
      <BulkActionsDropdown>
        <DeleteMenuItem onSelect={() => onDelete()} />
      </BulkActionsDropdown>
    {showDeleteDialog && (
      <ConfirmDialog
        title={t('Delete event notifications')}
        show
        btnConfirmStyle="danger"
        btnConfirmText={t('Delete')}
        onConfirm={_deleteEventNotifications}
        onCancel={() => setShowDeleteDialog(false)}>
        {t(
          '{count, plural, one{Do you really want to remove # event notification?} other{Do you really want to remove # event notifications?}}',
          {
            count: selectedItemsAmount,
          },
        )}
      </ConfirmDialog>
    )}
    </>
  );
};

export default BulkActions;
