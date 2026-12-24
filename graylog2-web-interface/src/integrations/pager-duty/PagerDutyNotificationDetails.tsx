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

import { ReadOnlyFormGroup } from 'components/common';
import { translate } from 'i18n/translate';

import type { PagerDutyConfig } from './PagerDutyConfig';

type PagerDutyNotificationDetailsProps = {
  notification: {
    config: PagerDutyConfig;
  };
};

const PagerDutyNotificationDetails = ({ notification }: PagerDutyNotificationDetailsProps) => (
  <>
    <ReadOnlyFormGroup label={translate('Routing Key')} value={notification.config?.routing_key} />
    <ReadOnlyFormGroup label={translate('Incident Title')} value={notification.config?.pager_duty_title} />
    <ReadOnlyFormGroup label={translate('Custom Incident')} value={notification.config?.custom_incident} />
    {notification?.config?.custom_incident && notification.config?.key_prefix && (
      <ReadOnlyFormGroup label={translate('Key Prefix')} value={notification.config?.key_prefix} />
    )}
    {notification?.config?.custom_incident && notification.config?.incident_key && (
      <ReadOnlyFormGroup label={translate('Incident Key')} value={notification.config?.incident_key} />
    )}
    <ReadOnlyFormGroup label={translate('Client Name')} value={notification.config?.client_name} />
    <ReadOnlyFormGroup label={translate('Client URL')} value={notification.config?.client_url} />
  </>
);

export default PagerDutyNotificationDetails;
