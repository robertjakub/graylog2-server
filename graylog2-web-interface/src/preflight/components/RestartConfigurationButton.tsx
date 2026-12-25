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

import Button from 'components/bootstrap/Button';
import { ConfirmDialog } from 'components/common';
import fetch from 'logic/rest/FetchProvider';
import { qualifyUrl } from 'util/URLUtils';
import UserNotification from 'util/UserNotification';
import useTranslation from 'i18n/useTranslation';

const ResumeConfigurationButton = () => {
  const { t } = useTranslation();
  const [isRestartingConfiguration, setIsRestartingConfiguration] = useState(false);
  const [showRestartDialog, setShowRestartDialog] = useState(false);
  const onResumeStartup = useCallback(() => {
    setShowRestartDialog(true);
  }, []);

  const _restartConfiguration = useCallback(() => {
    setShowRestartDialog(false);
    fetch('DELETE', qualifyUrl('/api/startOver'), undefined, false)
        .then(() => {
          setIsRestartingConfiguration(true);
        })
        .catch((error) => {
          UserNotification.error(
            t('Resuming startup failed with error: {error}', { error }),
            t('Could not resume startup'),
          );
        })
        .finally(() => {
          setIsRestartingConfiguration(false);
        });
  }, [setIsRestartingConfiguration, t]);

  return (
    <>
      <Button bsSize="xs" bsStyle="danger" onClick={onResumeStartup}>
        {isRestartingConfiguration ? t('restarting...') : t('restart')}
      </Button>
      {showRestartDialog && (
        <ConfirmDialog
          title={t('Restart configuration')}
          show
          btnConfirmStyle="danger"
          onConfirm={_restartConfiguration}
          onCancel={() => setShowRestartDialog(false)}>
          {t('Are you sure you want to restart the configuration? All previous changes will be deleted.')}
        </ConfirmDialog>
      )}
    </>
  );
};

export default ResumeConfigurationButton;
