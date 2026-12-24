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

import 'components/authentication/bindings'; // Bind all authentication plugins
import AuthenticationPageNavigation from 'components/authentication/AuthenticationPageNavigation';
import GettingStarted from 'components/authentication/BackendCreate/GettingStarted';
import { DocumentTitle, PageHeader } from 'components/common';
import useActiveBackend from 'components/authentication/useActiveBackend';
import DocsHelper from 'util/DocsHelper';
import BackendActionLinks from 'components/authentication/BackendActionLinks';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

const AuthenticationCreatePage = () => {
  const { t } = useTranslation();
  const { finishedLoading, activeBackend } = useActiveBackend();

  return (
    <DocumentTitle title={t('Create Authentication Service')}>
      <AuthenticationPageNavigation />
      <PageHeader
        title={t('Create Authentication Service')}
        actions={<BackendActionLinks activeBackend={activeBackend} finishedLoading={finishedLoading} />}
        documentationLink={{
          title: translate('Authentication documentation'),
          path: DocsHelper.PAGES.USERS_ROLES,
        }}>
        <span>{t('Configure authentication services of this cluster.')}</span>
      </PageHeader>

      <GettingStarted title={t('Create New Authentication Service')} />
    </DocumentTitle>
  );
};

export default AuthenticationCreatePage;
