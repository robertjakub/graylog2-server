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

import { DocumentTitle } from 'components/common';
import { getEnterpriseGroupSyncPlugin } from 'util/AuthenticationService';
import type { WizardFormValues } from 'components/authentication/directoryServices/BackendWizard/BackendWizardContext';
import { translate } from 'i18n/translate';

import WizardPageHeader from './WizardPageHeader';

import BackendWizard from '../BackendWizard';
import handleCreate from '../HandleCreate';

export const getHelp = () => ({
  // server config help
  systemUserDn: (
    <span>
      {translate(
        'The username for the initial connection to the Active Directory server, e.g. {example}. This needs to match the {attribute} of that user.',
        {
          example: <code>ldapbind@some.domain</code>,
          attribute: <code>userPrincipalName</code>,
        },
      )}
    </span>
  ),
  systemUserPassword: translate('The password for the initial connection to the Active Directory server.'),
  // user sync help
  userSearchBase: (
    <span>
      {translate('The base tree to limit the Active Directory search query to, e.g. {example}.', {
        example: <code>cn=users,dc=example,dc=com</code>,
      })}
    </span>
  ),
  userSearchPattern: (
    <span>
      {translate('For example {pattern}. The string {placeholder} will be replaced by the entered username.', {
        pattern: (
          <code className="text-nowrap">{`(&(objectClass=user)(|(sAMAccountName={0})(userPrincipalName={0})))`}</code>
        ),
        placeholder: <code>{'{0}'}</code>,
      })}
    </span>
  ),
  userNameAttribute: (
    <span>
      {translate(
        'Which Active Directory attribute to use for the full name of the synchronized user, e.g. {attribute}. Try to load a test user in the sidebar section {section}, if you are unsure which attribute to use.',
        {
          attribute: <code>userPrincipalName</code>,
          section: <i>{translate('User Login Test')}</i>,
        },
      )}
    </span>
  ),
  userFullNameAttribute: (
    <span>
      {translate(
        'Which Active Directory attribute to use for the full name of a synchronized user, e.g. {attribute}.',
        { attribute: <code>displayName</code> },
      )}
    </span>
  ),
  defaultRoles: (
    <span>
      {translate(
        'The default roles synchronized user will obtain. All users need the {role} role, to use the web interface',
        { role: <code>{translate('Reader')}</code> },
      )}
    </span>
  ),
  defaultUserTimezone: <span>{translate('Choose the default time zone for new users.')}</span>,
});

export const AUTH_BACKEND_META = {
  serviceTitle: 'Active Directory',
  serviceType: 'active-directory',
};

const INITIAL_VALUES: Partial<WizardFormValues> = {
  title: AUTH_BACKEND_META.serviceTitle,
  serverHost: 'localhost',
  serverPort: 636,
  transportSecurity: 'tls',
  userSearchPattern: '(&(objectClass=user)(|(sAMAccountName={0})(userPrincipalName={0})))',
  userFullNameAttribute: 'displayName',
  userNameAttribute: 'userPrincipalName',
  verifyCertificates: true,
};

const BackendCreate = () => {
  const enterpriseGroupSyncPlugin = getEnterpriseGroupSyncPlugin();
  const {
    help: groupSyncHelp = {},
    excludedFields: groupSyncExcludedFields = {},
    initialValues: initialGroupSyncValues,
  } = enterpriseGroupSyncPlugin?.wizardConfig?.activeDirectory ?? {};
  const help = { ...getHelp(), ...groupSyncHelp };
  const initialValues = { ...INITIAL_VALUES, ...initialGroupSyncValues };
  const excludedFields = { ...groupSyncExcludedFields, userUniqueIdAttribute: true, emailAttributes: true };

  return (
    <DocumentTitle title={translate('Create Active Directory Authentication Services')}>
      <WizardPageHeader />
      <BackendWizard
        authBackendMeta={AUTH_BACKEND_META}
        help={help}
        excludedFields={excludedFields}
        initialValues={initialValues}
        onSubmit={handleCreate}
      />
    </DocumentTitle>
  );
};

export default BackendCreate;
