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

import { Modal } from 'components/bootstrap';
import ModalSubmit from 'components/common/ModalSubmit';
import { translate } from 'i18n/translate';

type Props = {
  btnConfirmDisabled?: boolean;
  // `danger` when confirming destroys data, e.g. deleting an entity.
  btnConfirmStyle?: 'primary' | 'danger';
  btnConfirmText?: React.ReactNode;
  children: React.ReactNode;
  hideCancelButton?: boolean;
  isAsyncSubmit?: boolean;
  isSubmitting?: boolean;
  onCancel?: () => void;
  onConfirm: () => void;
  show?: boolean;
  submitLoadingText?: string;
  title: string | React.ReactNode;
};

/**
 * Component that displays a confirmation dialog box that the user can
 * cancel or confirm.
 */
const ConfirmDialog = ({
  btnConfirmDisabled = false,
  btnConfirmStyle = 'primary',
  btnConfirmText,
  children,
  hideCancelButton = false,
  isAsyncSubmit = undefined,
  isSubmitting = undefined,
  onCancel = () => {},
  onConfirm,
  show = false,
  submitLoadingText = undefined,
  title,
}: Props) => {
  // Was a module-scope prop default (`btnConfirmText = 'Confirm'`), so it was
  // both untranslatable there and leaking: 28 of the 39 call sites rely on it,
  // which is why confirmation dialogs showed an English button under a
  // translated title and body. Resolved inside the component instead.
  const confirmText = btnConfirmText ?? translate('Confirm');

  const onHide = hideCancelButton ? onConfirm : onCancel;

  const submit = hideCancelButton ? (
    <ModalSubmit
      autoFocus
      onSubmit={onConfirm}
      submitButtonType="button"
      disabledSubmit={btnConfirmDisabled}
      submitButtonStyle={btnConfirmStyle}
      submitButtonText={confirmText}
    />
  ) : (
    <ModalSubmit
      autoFocus
      disabledSubmit={btnConfirmDisabled}
      displayCancel
      isAsyncSubmit={isAsyncSubmit}
      isSubmitting={isSubmitting}
      onCancel={onCancel}
      onSubmit={onConfirm}
      submitButtonStyle={btnConfirmStyle}
      submitButtonText={confirmText}
      submitButtonType="button"
      submitLoadingText={submitLoadingText}
    />
  );

  return (
    <Modal show={show} onHide={onHide} isConfirmDialog>
      <Modal.Header>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>

      <Modal.Body>{children}</Modal.Body>

      <Modal.Footer>{submit}</Modal.Footer>
    </Modal>
  );
};

export default ConfirmDialog;
