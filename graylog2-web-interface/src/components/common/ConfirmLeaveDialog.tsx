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
import { useBlocker } from 'react-router-dom';
import { useCallback, useEffect } from 'react';

import { ConfirmDialog } from 'components/common';
import AppConfig from 'util/AppConfig';
import { translate } from 'i18n/translate';

/**
 * This component should be conditionally rendered if you have a form that is in a "dirty" state. It will confirm with the user that they want to navigate away, refresh, or in any way unload the component.
 * The `ignoredRoutes` prop is an array of routes that should not trigger the confirmation dialog.
 */
type Props = {
  question?: string;
  ignoredRoutes?: Array<string>;
};

const ConfirmLeaveDialog = ({ question = 'Are you sure?', ignoredRoutes = [] }: Props) => {
  const handleLeavePage = useCallback(
    (e) => {
      if (AppConfig.gl2DevMode()) {
        return null;
      }

      // eslint-disable-next-line no-param-reassign
      e.returnValue = question;

      return question;
    },
    [question],
  );

  useEffect(() => {
    window.addEventListener('beforeunload', handleLeavePage);

    return () => {
      window.removeEventListener('beforeunload', handleLeavePage);
    };
  }, [handleLeavePage]);

  const blocker = useBlocker(
    (history) =>
      !AppConfig.gl2DevMode() &&
      history.nextLocation.pathname !== history.currentLocation.pathname &&
      !ignoredRoutes.includes(history.nextLocation.pathname),
  );

  if (typeof blocker === 'string') {
    return null;
  }

  return (
    <ConfirmDialog
      title={translate('Leave page?')}
      show={blocker.state === 'blocked'}
      onConfirm={() => blocker.proceed()}
      onCancel={() => blocker.reset()}>
      {translate(question)}
    </ConfirmDialog>
  );
};

/** @component */
export default ConfirmLeaveDialog;
