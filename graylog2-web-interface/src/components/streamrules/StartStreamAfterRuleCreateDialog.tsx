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

import { ConfirmDialog } from 'components/common';
import { translate } from 'i18n/translate';

type Props = {
  show: boolean;
  streamTitle?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
};

const StartStreamAfterRuleCreateDialog = ({
  show,
  streamTitle = '',
  onConfirm,
  onCancel,
  isSubmitting = false,
}: Props) => (
  <ConfirmDialog
    show={show}
    title={translate('Start stream?')}
    btnConfirmText={translate('Start Stream')}
    submitLoadingText={translate('Starting Stream...')}
    isAsyncSubmit
    isSubmitting={isSubmitting}
    onConfirm={onConfirm}
    onCancel={onCancel}>
    {translate('Stream Rules on this stream are currently paused and will not take effect.')}
    {streamTitle ? (
      <>
        {' '}
        {translate('Would you like to start stream')} <strong>{streamTitle}</strong>?
      </>
    ) : (
      ' Would you like to start this stream?'
    )}
  </ConfirmDialog>
);

export default StartStreamAfterRuleCreateDialog;
