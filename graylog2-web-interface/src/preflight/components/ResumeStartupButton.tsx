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

import { ConfirmDialog } from 'components/common';
import useProductName from 'brand-customization/useProductName';
import fetch from 'logic/rest/FetchProvider';
import useDataNodes from 'preflight/hooks/useDataNodes';
import { qualifyUrl } from 'util/URLUtils';
import Button from 'components/bootstrap/Button';
import UserNotification from 'util/UserNotification';
import useTranslation from 'i18n/useTranslation';

type Props = {
  setIsWaitingForStartup: React.Dispatch<React.SetStateAction<boolean>>;
  children?: React.ReactNode;
  compact?: boolean;
};

const ResumeStartupButton = ({ setIsWaitingForStartup, children, compact = false }: Props) => {
  const productName = useProductName();
  const { t } = useTranslation();
  const { data: dataNodes } = useDataNodes();
  const [showResumeDialog, setShowResumeDialog] = useState(false);

  const _resumeStartup = useCallback(() => {
    setShowResumeDialog(false);

    const status = dataNodes?.length ? 'finish' : 'skip';

    fetch('POST', qualifyUrl(`/api/status/${status}-config`), undefined, false)
      .then(() => {
        setIsWaitingForStartup(true);
      })
      .catch((error) => {
        setIsWaitingForStartup(false);

        UserNotification.error(
          t('Resuming startup failed with error: {error}', { error }),
          t('Could not resume startup'),
        );
      });
  }, [dataNodes?.length, setIsWaitingForStartup, t]);

  const onResumeStartup = useCallback(() => {
    if (!dataNodes?.length) {
      setShowResumeDialog(true);

      return;
    }

    _resumeStartup();
  }, [dataNodes?.length, _resumeStartup]);

  return (
    <>
      <Button bsStyle="info" bsSize={compact ? 'xs' : 'small'} onClick={onResumeStartup}>
        {children ?? t('Resume startup')}
      </Button>
      {showResumeDialog && (
        <ConfirmDialog
          title={t('Resume startup')}
          show
          btnConfirmStyle="danger"
          onConfirm={_resumeStartup}
          onCancel={() => setShowResumeDialog(false)}>
          {t(
            'Are you sure you want to resume startup without a running {product} data node? This will cause the configuration to fall back to using an Opensearch instance on localhost:9200.',
            { product: productName },
          )}
        </ConfirmDialog>
      )}
    </>
  );
};

export default ResumeStartupButton;
