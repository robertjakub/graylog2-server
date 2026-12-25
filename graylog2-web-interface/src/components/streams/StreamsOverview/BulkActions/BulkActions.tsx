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

import { Streams } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import type { IndexSet } from 'stores/indices/IndexSetsStore';
import { MenuItem, DeleteMenuItem } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import BulkActionsDropdown from 'components/common/EntityDataTable/BulkActionsDropdown';
import StopStreamsAction from 'components/streams/StreamsOverview/BulkActions/StopStreamsAction';
import SearchStreamsAction from 'components/streams/StreamsOverview/BulkActions/SearchStreamsAction';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import useTranslation from 'i18n/useTranslation';
import IfPermitted from 'components/common/IfPermitted';

import StartStreamsAction from './StartStreamsAction';
import AssignIndexSetModal from './AssignIndexSetModal';

type Props = {
  indexSets: Array<IndexSet>;
};

const ACTION_SUCCESS_MESSAGES = {
  started: '{count, plural, one{# stream was started successfully.} other{# streams were started successfully.}}',
  stopped: '{count, plural, one{# stream was stopped successfully.} other{# streams were stopped successfully.}}',
  deleted: '{count, plural, one{# stream was deleted successfully.} other{# streams were deleted successfully.}}',
} as const;

const ACTION_FAILURE_MESSAGES = {
  started:
    '{failedCount} out of {count, plural, one{# selected stream} other{# selected streams}} could not be started.',
  stopped:
    '{failedCount} out of {count, plural, one{# selected stream} other{# selected streams}} could not be stopped.',
  deleted:
    '{failedCount} out of {count, plural, one{# selected stream} other{# selected streams}} could not be deleted.',
} as const;

export type BulkActionVerb = keyof typeof ACTION_SUCCESS_MESSAGES;

const BulkActions = ({ indexSets }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const [showIndexSetModal, setShowIndexSetModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const selectedItemsAmount = selectedEntities?.length;
  const refetchStreams = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: ['streams', 'overview'],
      }),
    [queryClient],
  );

  const toggleAssignIndexSetModal = useCallback(() => {
    setShowIndexSetModal((cur) => !cur);
  }, []);

  const handleFailures = useCallback(
    (failures: Array<{ entity_id: string }>, actionVerb: BulkActionVerb) => {
      if (failures?.length) {
        const notDeletedStreamIds = failures.map(({ entity_id }) => entity_id);
        setSelectedEntities(notDeletedStreamIds);
        UserNotification.error(
          t(ACTION_FAILURE_MESSAGES[actionVerb], {
            failedCount: notDeletedStreamIds.length,
            count: selectedItemsAmount ?? 0,
          }),
        );
      } else {
        setSelectedEntities([]);
        UserNotification.success(
          t(ACTION_SUCCESS_MESSAGES[actionVerb], { count: selectedItemsAmount ?? 0 }),
          t('Success'),
        );
      }
    },
    [selectedItemsAmount, setSelectedEntities, t],
  );

  const onDelete = useCallback(() => {
    setShowDeleteDialog(true);
  }, []);

  const _deleteStreams = useCallback(() => {
    setShowDeleteDialog(false);
    Streams.bulkDelete({ entity_ids: selectedEntities })
      .then(({ failures }) => handleFailures(failures, 'deleted'))
      .catch((error) => {
        UserNotification.error(t('An error occurred while deleting streams. {error}', { error }));
      })
      .finally(() => {
        refetchStreams();
      });
  }, [handleFailures, refetchStreams, selectedEntities, t]);

  return (
    <>
      {showIndexSetModal && (
        <AssignIndexSetModal
          toggleShowModal={toggleAssignIndexSetModal}
          indexSets={indexSets}
          refetchStreams={refetchStreams}
        />
      )}
      <BulkActionsDropdown>
        <IfPermitted permissions="indexsets:read">
          <MenuItem onSelect={toggleAssignIndexSetModal}>{t('Assign index set')}</MenuItem>
        </IfPermitted>
        <SearchStreamsAction />
        <StartStreamsAction
          handleFailures={handleFailures}
          refetchStreams={refetchStreams}
          count={selectedItemsAmount}
        />

        <StopStreamsAction
          handleFailures={handleFailures}
          refetchStreams={refetchStreams}
          count={selectedItemsAmount}
        />

        <DeleteMenuItem onSelect={onDelete} />
      </BulkActionsDropdown>
      {showDeleteDialog && (
        <ConfirmDialog
          title={t('Delete streams')}
          show
          btnConfirmStyle="danger"
          btnConfirmText={t('Delete')}
          onConfirm={_deleteStreams}
          onCancel={() => setShowDeleteDialog(false)}>
          {t(
            'Do you really want to remove {count, plural, one{# stream} other{# streams}}? This action cannot be undone.',
            { count: selectedItemsAmount ?? 0 },
          )}
        </ConfirmDialog>
      )}
    </>
  );
};

export default BulkActions;
