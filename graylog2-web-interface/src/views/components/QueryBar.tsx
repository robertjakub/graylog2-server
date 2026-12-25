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
import { useCallback, useContext, useRef, useState } from 'react';
import type * as Immutable from 'immutable';

import { ConfirmDialog } from 'components/common';
import useTranslation from 'i18n/useTranslation';
import DashboardPageContext from 'views/components/contexts/DashboardPageContext';
import ConfirmDeletingDashboardPage from 'views/logic/views/ConfirmDeletingDashboardPage';
import useQueryIds from 'views/hooks/useQueryIds';
import useQueryTitles from 'views/hooks/useQueryTitles';
import useViewMetadata from 'views/hooks/useViewMetadata';
import type { ViewsDispatch } from 'views/stores/useViewsDispatch';
import useViewsDispatch from 'views/stores/useViewsDispatch';
import { selectQuery, createQuery, removeQuery } from 'views/logic/slices/viewSlice';
import useWidgetIds from 'views/components/useWidgetIds';
import { setTitle } from 'views/logic/slices/titlesActions';

import QueryTabs from './QueryTabs';

const onRemovePage = async (
  dashboardId: string,
  queryId: string,
  activeQueryId: string,
  queries: Immutable.OrderedSet<string>,
  widgetIds: Immutable.Map<string, Immutable.List<string>>,
  dispatch: ViewsDispatch,
  defaultConfirm: () => Promise<boolean | null>,
) => {
  if (queries.size === 1) {
    return Promise.resolve();
  }

  const result = await ConfirmDeletingDashboardPage(dashboardId, activeQueryId, widgetIds, defaultConfirm);

  if (result === true) {
    dispatch(removeQuery(queryId));
  }

  return Promise.resolve();
};

const QueryBar = () => {
  const queries = useQueryIds();
  const queryTitles = useQueryTitles();
  const { activeQuery: activeQueryId, id: dashboardId } = useViewMetadata();
  const { setDashboardPage } = useContext(DashboardPageContext);
  const widgetIds = useWidgetIds();
  const dispatch = useViewsDispatch();
  const { t } = useTranslation();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const deleteResolveRef = useRef<((confirmed: boolean) => void) | undefined>(undefined);

  // The default page-deletion ask lives here as a dialog; the hook chain gets
  // a promise the dialog settles (confirm deletes, cancel aborts).
  const _requestDeleteConfirmation = useCallback(
    () =>
      new Promise<boolean>((resolve) => {
        deleteResolveRef.current = resolve;
        setShowDeleteDialog(true);
      }),
    [],
  );

  const onSelectPage = useCallback(
    (pageId: string) => {
      if (pageId === 'new') {
        dispatch(createQuery()).then((newPageId) => setDashboardPage(newPageId));
      } else {
        setDashboardPage(pageId);
        dispatch(selectQuery(pageId));
      }
    },
    [dispatch, setDashboardPage],
  );

  const removePage = useCallback(
    (queryId: string) =>
      onRemovePage(dashboardId, queryId, activeQueryId, queries, widgetIds, dispatch, _requestDeleteConfirmation),
    [dashboardId, activeQueryId, queries, widgetIds, dispatch, _requestDeleteConfirmation],
  );

  const _onTitleChange = useCallback(
    (queryId: string, newTitle: string) => dispatch(setTitle(queryId, 'tab', 'title', newTitle)),
    [dispatch],
  );

  return (
    <>
      <QueryTabs
        queries={queries}
        titles={queryTitles}
        dashboardId={dashboardId}
        onSelect={onSelectPage}
        onTitleChange={_onTitleChange}
        onRemove={removePage}
      />
      {showDeleteDialog && (
        <ConfirmDialog
          title={t('Delete dashboard page')}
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
          {t('You have unsaved changes in configuration form. This action will rollback them.')}
        </ConfirmDialog>
      )}
    </>
  );
};

export default QueryBar;
