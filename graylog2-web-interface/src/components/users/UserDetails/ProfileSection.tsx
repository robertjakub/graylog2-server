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
import type User from 'logic/users/User';
import SectionComponent from 'components/common/Section/SectionComponent';
import useTranslation from 'i18n/useTranslation';

type Props = {
  user: User;
};

const ProfileSection = ({
  user: {
    username,
    fullName,
    firstName,
    lastName,
    email,
    clientAddress,
    lastActivity,
    sessionActive,
    accountStatus,
    authServiceEnabled,
  },
}: Props) => {
  const { t } = useTranslation();
  const isOldUser = () => fullName && !firstName && !lastName;

  return (
    <SectionComponent title={t('Profile')}>
      <ReadOnlyFormGroup label={t('Username')} value={username} />
      {isOldUser() && <ReadOnlyFormGroup label={t('Full name')} value={fullName} />}
      <ReadOnlyFormGroup label={t('First Name')} value={firstName} />
      <ReadOnlyFormGroup label={t('Last Name')} value={lastName} />
      <ReadOnlyFormGroup label={t('E-Mail Address')} value={email} />
      <ReadOnlyFormGroup label={t('Client Address')} value={clientAddress} />
      <ReadOnlyFormGroup label={t('Last Activity')} value={lastActivity} />
      <ReadOnlyFormGroup label={t('Logged In')} value={sessionActive} />
      <ReadOnlyFormGroup
        label={t('Enabled')}
        value={accountStatus === 'enabled'}
        help={
          !authServiceEnabled && accountStatus === 'enabled'
            ? 'Authentication service is disabled, user cannot log in'
            : ''
        }
      />
    </SectionComponent>
  );
};

export default ProfileSection;
