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
import React from 'react';

import { ConfirmDialog } from 'components/common';
import { translate } from 'i18n/translate';

const ForceStartConfirmDialog = ({
  title,
  intro,
  confirmText,
  submittingText,
  failedChecks,
  isSubmitting,
  onCancel,
  onConfirm,
}: {
  title?: string;
  intro?: string;
  confirmText?: string;
  submittingText?: string;
  failedChecks: Array<string>;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <ConfirmDialog
    show
    title={title ?? translate('Start OpenSearch upgrade anyway?')}
    btnConfirmText={confirmText ?? translate('Start anyway')}
    isAsyncSubmit
    isSubmitting={isSubmitting}
    onCancel={onCancel}
    onConfirm={onConfirm}
    submitLoadingText={submittingText ?? translate('Starting...')}>
    <p>{intro ?? translate('The backend reported that the normal preflight checks did not pass.')}</p>
    <ul>
      {failedChecks.map((failedCheck) => (
        <li key={failedCheck}>{failedCheck}</li>
      ))}
    </ul>
  </ConfirmDialog>
);

export default ForceStartConfirmDialog;
