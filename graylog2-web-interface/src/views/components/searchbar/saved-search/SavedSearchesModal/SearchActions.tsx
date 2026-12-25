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

import { Button } from 'components/bootstrap';
import { ConfirmDialog, IfPermitted, ShareButton } from 'components/common';
import type View from 'views/logic/views/View';
import EntityShareModal from 'components/permissions/EntityShareModal';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import { useTableFetchContext } from 'components/common/PaginatedEntityTable';
import useGetPermissionsByScope from 'hooks/useScopePermissions';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type Props = {
  search: View;
  onDeleteSavedSearch: (search: View) => Promise<void>;
  activeSavedSearchId: string;
};

const SearchActions = ({ search, onDeleteSavedSearch, activeSavedSearchId }: Props) => {
  const { t } = useTranslation();
  const { deselectEntity } = useSelectedEntities();
  const { refetch } = useTableFetchContext();
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const { scopePermissions } = useGetPermissionsByScope({ _scope: search.scope });

  const toggleEntityShareModal = useCallback(() => {
    setShowShareModal((cur) => !cur);
  }, []);

  const _deleteSavedSearch = useCallback(() => {
    setShowDeleteDialog(false);
    onDeleteSavedSearch(search).then(() => {
      if (search.id !== activeSavedSearchId) {
        refetch();
      }

      deselectEntity(search.id);
    });
  }, [search, onDeleteSavedSearch, activeSavedSearchId, refetch, deselectEntity]);

  return (
    <>
      <ShareButton bsSize="xsmall" entityId={search.id} entityType="search" onClick={() => setShowShareModal(true)} />
      {scopePermissions?.is_mutable && (
        <IfPermitted permissions={[`view:delete:${search.id}`, 'view:delete']} anyPermissions>
          <Button
            onClick={(e) => {
              e.stopPropagation();
              setShowDeleteDialog(true);
            }}
            role="button"
            bsSize="xsmall"
            bsStyle="danger"
            title={t('Delete search {title}', { title: search.title })}
            tabIndex={0}>
            {translate('Delete')}
          </Button>
        </IfPermitted>
      )}
      {showDeleteDialog && (
        <ConfirmDialog
          title={t('Delete saved search')}
          show
          btnConfirmStyle="danger"
          btnConfirmText={t('Delete')}
          onConfirm={_deleteSavedSearch}
          onCancel={() => setShowDeleteDialog(false)}>
          {translate('You are about to delete saved search: "{title}". Are you sure?', { title: search.title })}
        </ConfirmDialog>
      )}
      {showShareModal && (
        <EntityShareModal
          entityId={search.id}
          entityType="search"
          entityTitle={search.title}
          description={t('Search for a User or Team to add as collaborator on this search.')}
          onClose={toggleEntityShareModal}
        />
      )}
    </>
  );
};

export default SearchActions;
