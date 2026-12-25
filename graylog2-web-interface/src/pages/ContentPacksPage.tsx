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
import styled, { css } from 'styled-components';

import { Row, Col, ButtonToolbar, Button } from 'components/bootstrap';
import Spinner from 'components/common/Spinner';
import UserNotification from 'util/UserNotification';
import { ConfirmDialog, DocumentTitle, PageHeader } from 'components/common';
import ContentPacksList from 'components/content-packs/ContentPacksList';
import ContentPackUploadControls from 'components/content-packs/ContentPackUploadControls';
import { deleteContentPack, installContentPack } from 'hooks/useContentPackMutations';
import useContentPacks from 'components/content-packs/hooks/useContentPacks';
import MarketplaceLink from 'components/support/MarketplaceLink';
import type { EntitySharePayload } from 'actions/permissions/EntityShareActions';
import CreateButton from 'components/common/CreateButton';
import useTranslation from 'i18n/useTranslation';

const ConfigurationBundles = styled.div(
  ({ theme }) => css`
    font-size: ${theme.fonts.size.body};
    font-weight: normal;
    margin-top: 15px;
  `,
);

const ContentPacksPage = () => {
  const { t } = useTranslation();
  const { data, isInitialLoading, refetch } = useContentPacks();
  const [pendingDeletePackId, setPendingDeletePackId] = useState<string | undefined>(undefined);

  const _deleteContentPack = useCallback(
    (contentPackId: string) => {
      if (pendingDeletePackId !== contentPackId) {
        setPendingDeletePackId(contentPackId);

        return;
      }

      setPendingDeletePackId(undefined);
      deleteContentPack(contentPackId).then(
          () => {
            UserNotification.success('Content Pack deleted successfully.', 'Success');
            refetch();
          },
          (error) => {
            let err_message = error.message;
            const err_body = error.additional.body;

            if (err_body && err_body.message) {
              err_message = error.additional.body.message;
            }

            UserNotification.error(t('Deleting bundle failed: {error}', { error: err_message }), t('Error'));
          },
        );
    },
    [pendingDeletePackId, refetch, t],
  );

  const _installContentPack = useCallback(
    (contentPackId: string, contentPackRev: number, parameters: unknown, shareRequest: EntitySharePayload) => {
      installContentPack(contentPackId, contentPackRev, parameters, shareRequest).then(
        () => {
          UserNotification.success(t('Content Pack installed successfully.'), t('Success'));
          refetch();
        },
        (error) => {
          UserNotification.error(
            t('Installing content pack failed with status: {error}. Could not install Content Pack with ID: {id}', {
              error,
              id: contentPackId,
            }),
          );
        },
      );
    },
    [refetch, t],
  );

  if (isInitialLoading) {
    return <Spinner />;
  }

  const { content_packs: contentPacks, content_packs_metadata: contentPackMetadata } = data;

  return (
    <DocumentTitle title={t('Content Packs')}>
      <span>
        <PageHeader
          title={t('Content Packs')}
          topActions={<Button bsStyle="info">{t('Content Packs')}</Button>}
          actions={
            <ButtonToolbar>
              <ContentPackUploadControls />
              <CreateButton entityKey="Content Pack" />
            </ButtonToolbar>
          }>
          <span>
            {t(
              'Content Packs accelerate the set up process for a specific data source. A Content Pack can include inputs/extractors, streams, and dashboards.',
            )}
            <br />
            <MarketplaceLink prefix={t('Find more Content Packs in')} />
          </span>
        </PageHeader>

        <Row className="content">
          <Col md={12}>
            <ConfigurationBundles>
              <ContentPacksList
                contentPacks={contentPacks}
                contentPackMetadata={contentPackMetadata}
                onDeletePack={_deleteContentPack}
                onInstall={_installContentPack}
              />
            </ConfigurationBundles>
          </Col>
        </Row>
      </span>
      {pendingDeletePackId && (
        <ConfirmDialog
          title={t('Delete content pack')}
          show
          btnConfirmStyle="danger"
          onConfirm={() => pendingDeletePackId && _deleteContentPack(pendingDeletePackId)}
          onCancel={() => setPendingDeletePackId(undefined)}>
          {t('You are about to delete this Content Pack, are you sure?')}
        </ConfirmDialog>
      )}
    </DocumentTitle>
  );
};

export default ContentPacksPage;
