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
import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { EventsDefinitions } from '@graylog/server-api';

import { ConfirmDialog } from 'components/common';
import UserNotification from 'util/UserNotification';
import { MenuItem, DeleteMenuItem } from 'components/bootstrap';
import formatFailureReasons from 'util/formatFailureReasons';
import BulkActionsDropdown from 'components/common/EntityDataTable/BulkActionsDropdown';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import { EVENT_DEFINITIONS_QUERY_KEY } from 'components/event-definitions/hooks/useEventDefinitions';
import { translate } from 'i18n/translate';

const ACTION_TYPES = {
  DELETE: 'delete',
  DISABLE: 'disable',
  ENABLE: 'enable',
} as const;

type ActionType = (typeof ACTION_TYPES)[keyof typeof ACTION_TYPES];

const ACTION_TEXT = {
  [ACTION_TYPES.DELETE]: {
    dialogTitle: 'Delete Event Definitions',
    dialogBody: (count: number) =>
      translate(
        'Are you sure you want to delete {count, plural, one{# event definition} other{# event definitions}}?',
        { count },
      ),
    bulkAction: EventsDefinitions.bulkDelete,
  },
  [ACTION_TYPES.DISABLE]: {
    dialogTitle: 'Disable Event Definitions',
    dialogBody: (count: number) =>
      translate(
        'Are you sure you want to disable {count, plural, one{# event definition} other{# event definitions}}?',
        { count },
      ),
    bulkAction: EventsDefinitions.bulkUnschedule,
  },
  [ACTION_TYPES.ENABLE]: {
    dialogTitle: 'Enable Event Definitions',
    dialogBody: (count: number) =>
      translate(
        'Are you sure you want to enable {count, plural, one{# event definition} other{# event definitions}}?',
        { count },
      ),
    bulkAction: EventsDefinitions.bulkSchedule,
  },
};

const ACTION_SUCCESS_MESSAGES: Record<ActionType, string> = {
  delete:
    '{count, plural, one{# event definition was deleted successfully.} other{# event definitions were deleted successfully.}}',
  disable:
    '{count, plural, one{# event definition was disabled successfully.} other{# event definitions were disabled successfully.}}',
  enable:
    '{count, plural, one{# event definition was enabled successfully.} other{# event definitions were enabled successfully.}}',
};

const ACTION_FAILURE_MESSAGES: Record<ActionType, string> = {
  delete:
    '{failedCount} out of {count, plural, one{# selected event definition} other{# selected event definitions}} could not be deleted.',
  disable:
    '{failedCount} out of {count, plural, one{# selected event definition} other{# selected event definitions}} could not be disabled.',
  enable:
    '{failedCount} out of {count, plural, one{# selected event definition} other{# selected event definitions}} could not be enabled.',
};

const ACTION_ERROR_MESSAGES: Record<ActionType, string> = {
  delete: 'An error occurred while deleting event definitions. {error}',
  disable: 'An error occurred while disabling event definitions. {error}',
  enable: 'An error occurred while enabling event definitions. {error}',
};

// The count sentence, then the reasons. The ticked rows show which definitions failed.
const getFailureMessage = (failures: Array<BulkFailure>, total: number, actionType: ActionType) => {
  const countLine = translate(ACTION_FAILURE_MESSAGES[actionType], {
    failedCount: failures.length,
    count: total,
  });
  const reasons = formatFailureReasons(failures.map(({ failure_explanation }) => failure_explanation));

  return reasons ? `${countLine} ${reasons}` : countLine;
};

type BulkFailure = { entity_id: string; failure_explanation?: string };

const BulkActions = () => {
  const queryClient = useQueryClient();
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const [showDialog, setShowDialog] = useState(false);
  const [actionType, setActionType] = useState<ActionType | null>(null);
  const selectedItemsAmount = selectedEntities?.length;
  const sendTelemetry = useSendTelemetry('event-definition-bulk');
  const refetchEventDefinitions = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: EVENT_DEFINITIONS_QUERY_KEY,
      }),
    [queryClient],
  );

  const updateState = ({ show, type }: { show: boolean; type: ActionType | null }) => {
    setShowDialog(show);
    setActionType(type);
  };

  const handleAction = (action: ActionType) => {
    switch (action) {
      case ACTION_TYPES.DELETE:
        sendTelemetry(TELEMETRY_EVENT_TYPE.EVENTDEFINITION_LIST.BULK_ACTION_DELETE_CLICKED, {
          app_action_value: 'delete-menuitem',
        });

        updateState({ show: true, type: ACTION_TYPES.DELETE });

        break;
      case ACTION_TYPES.ENABLE:
        sendTelemetry(TELEMETRY_EVENT_TYPE.EVENTDEFINITION_LIST.BULK_ACTION_ENABLE_CLICKED, {
          app_action_value: 'enable-menuitem',
        });

        updateState({ show: true, type: ACTION_TYPES.ENABLE });

        break;
      case ACTION_TYPES.DISABLE:
        sendTelemetry(TELEMETRY_EVENT_TYPE.EVENTDEFINITION_LIST.BULK_ACTION_DISABLE_CLICKED, {
          app_action_value: 'disable-menuitem',
        });

        updateState({ show: true, type: ACTION_TYPES.DISABLE });

        break;
      default:
        break;
    }
  };

  const handleClearState = () => {
    updateState({ show: false, type: null });
    refetchEventDefinitions();
  };

  const onAction = useCallback(() => {
    if (!actionType) {
      return;
    }

    ACTION_TEXT[actionType]
      .bulkAction({ entity_ids: selectedEntities })
      .then(({ failures }: { failures: Array<BulkFailure> }) => {
        if (failures?.length) {
          const notUpdatedDefinitionIds = failures.map(({ entity_id }) => entity_id);
          setSelectedEntities(notUpdatedDefinitionIds);
          UserNotification.error(getFailureMessage(failures, selectedItemsAmount, actionType));
        } else {
          setSelectedEntities([]);
          UserNotification.success(
            translate(ACTION_SUCCESS_MESSAGES[actionType], { count: selectedItemsAmount ?? 0 }),
            translate('Success'),
          );
        }
      })
      .catch((error) => {
        UserNotification.error(translate(ACTION_ERROR_MESSAGES[actionType], { error }));
      })
      .finally(() => {
        refetchEventDefinitions();
      });
  }, [actionType, refetchEventDefinitions, selectedEntities, selectedItemsAmount, setSelectedEntities]);

  const handleConfirm = () => {
    onAction();
    setShowDialog(false);
  };

  return (
    <>
      <BulkActionsDropdown>
        <MenuItem onSelect={() => handleAction(ACTION_TYPES.ENABLE)}>{translate('Enable')}</MenuItem>
        <MenuItem onSelect={() => handleAction(ACTION_TYPES.DISABLE)}>{translate('Disable')}</MenuItem>
        <DeleteMenuItem onSelect={() => handleAction(ACTION_TYPES.DELETE)} />
      </BulkActionsDropdown>
      {showDialog && actionType && (
        <ConfirmDialog
          title={translate(ACTION_TEXT[actionType].dialogTitle)}
          show
          onConfirm={handleConfirm}
          onCancel={handleClearState}>
          {ACTION_TEXT[actionType].dialogBody(selectedItemsAmount ?? 0)}
        </ConfirmDialog>
      )}
    </>
  );
};

export default BulkActions;
