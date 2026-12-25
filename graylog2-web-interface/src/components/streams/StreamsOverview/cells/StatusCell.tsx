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

import usePermissions from 'hooks/usePermissions';
import { Badge } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import useStreamMutations from 'hooks/useStreamMutations';
import type { Stream } from 'logic/streams/types';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import useTranslation from 'i18n/useTranslation';

type Props = {
  stream: Stream;
};

const StatusCell = ({ stream }: Props) => {
  const { t } = useTranslation();
  const { isAnyPermitted } = usePermissions();
  const userHasPermissions = isAnyPermitted([`streams:changestate:${stream.id}`, `streams:edit:${stream.id}`]);
  const disableChange = stream.is_default || !stream.is_editable || !userHasPermissions;
  const statusLabel = stream.disabled ? t('Paused') : t('Running');
  const toggleLabel = stream.disabled ? t('Start stream') : t('Pause stream');
  const toggleIcon = stream.disabled ? 'play_arrow' : 'pause';
  const title = disableChange ? statusLabel : toggleLabel;
  const sendTelemetry = useSendTelemetry();
  const { pauseStream, resumeStream } = useStreamMutations();
  const [showPauseDialog, setShowPauseDialog] = useState(false);

  const toggleStreamStatus = useCallback(async () => {
    sendTelemetry(TELEMETRY_EVENT_TYPE.STREAMS.STREAM_ITEM_STATUS_TOGGLED, {
      app_pathname: 'streams',
      app_action_value: 'stream-item-status',
      event_details: {
        enabled: !stream.disabled,
      },
    });

    // The api fns handle the error toast on rejection, so we swallow it here to avoid an unhandled rejection.
    if (stream.disabled) {
      await resumeStream(stream.id).catch(() => {});
    } else {
      setShowPauseDialog(true);
    }
  }, [sendTelemetry, stream.disabled, stream.id, resumeStream]);

  const _pauseStream = useCallback(async () => {
    setShowPauseDialog(false);
    // The api fns handle the error toast on rejection, so we swallow it here to avoid an unhandled rejection.
    await pauseStream(stream.id).catch(() => {});
  }, [pauseStream, stream.id]);

  return (
    <>
      <Badge
        color={stream.disabled ? 'warning' : 'success'}
        variant="light"
        dot
        onClick={disableChange ? undefined : toggleStreamStatus}
        title={title}
        aria-label={title}
        rightIcon={disableChange ? undefined : toggleIcon}>
        {statusLabel}
      </Badge>
      {showPauseDialog && (
        <ConfirmDialog
          title={t('Pause stream')}
          show
          onConfirm={_pauseStream}
          onCancel={() => setShowPauseDialog(false)}>
          {t('Do you really want to pause stream {title}?', { title: stream.title })}
        </ConfirmDialog>
      )}
    </>
  );
};

export default StatusCell;
