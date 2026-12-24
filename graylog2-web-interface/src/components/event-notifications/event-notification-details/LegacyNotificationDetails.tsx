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

import { ReadOnlyFormGroup, Spinner } from 'components/common';
import { Alert, Well } from 'components/bootstrap';
import { useLegacyEventNotificationTypes } from 'components/event-notifications/hooks/useEventNotifications';
import { translate } from 'i18n/translate';

import emailStyles from '../event-notification-types/EmailNotificationSummary.css';
import notificationStyles from '../event-notification-types/LegacyNotificationCommonStyles.css';

type LegacyNotificationDetailsProps = {
  notification: any;
};

const LegacyNotificationDetails = ({ notification }: LegacyNotificationDetailsProps) => {
  const { data } = useLegacyEventNotificationTypes();
  const legacyTypes = data?.types;
  const configurationValues = notification.config.configuration;
  const callbackType = notification.config.callback_type;
  const typeData = legacyTypes?.[callbackType];

  if (!legacyTypes) {
    return (
      <p>
        <Spinner text={translate('Loading legacy notification information...')} />
      </p>
    );
  }

  return (
    <>
      {!typeData && (
        <Alert bsStyle="danger" className={notificationStyles.legacyNotificationAlert}>
          {translate('Error in {title}: Unknown type {type}, please ensure the plugin is installed.', {
            title: notification.title || translate('Legacy Alarm Callback'),
            type: <code>{callbackType}</code>,
          })}
        </Alert>
      )}
      {typeData &&
        Object.entries(typeData.configuration).map(([key, value]) => {
          if (key === 'body' || key === 'script_args') {
            return (
              <ReadOnlyFormGroup
                key={key}
                label={value.human_name}
                value={
                  <Well bsSize="small" className={emailStyles.bodyPreview}>
                    {configurationValues[key] || <em>{translate('Empty body')}</em>}
                  </Well>
                }
              />
            );
          }

          return <ReadOnlyFormGroup key={key} label={value.human_name} value={configurationValues[key]} />;
        })}
    </>
  );
};

export default LegacyNotificationDetails;
