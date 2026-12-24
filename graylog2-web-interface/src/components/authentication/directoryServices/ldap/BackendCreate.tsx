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

import handleCreate from '../HandleCreate';
import BackendWizard from '../BackendWizard';

export const AUTH_BACKEND_META = {
  serviceType: 'ldap',
  serviceTitle: 'LDAP',
};

export const getHelp = () => ({
  // server config help
  systemUserDn: (
    <span>
      {translate(
        'The username for the initial connection to the LDAP server, e.g. {example}, this might be optional depending on your LDAP server.',
        { example: <code>cn=admin,dc=example,dc=com</code> },
      )}
    </span>
  ),
  systemUserPassword: translate('The password for the initial connection to the LDAP server.'),
  // user sync help
  userSearchBase: (
    <span>
      {translate('The base tree to limit the LDAP search query to, e.g. {example}.', {
        example: <code>cn=users,dc=example,dc=com</code>,
      })}
    </span>
  ),
  userSearchPattern: (
    <span>
      {translate('For example {pattern}. The string {placeholder} will be replaced by the entered username.', {
        pattern: <code className="text-nowrap">{`(&(uid={0})(objectClass=inetOrgPerson))`}</code>,
        placeholder: <code>{'{0}'}</code>,
      })}
    </span>
  ),
  userNameAttribute: (
    <span>
      {translate(
        'Which LDAP attribute to use for the username of the synchronized user, e.g {attribute}. Try to load a test user in the sidebar section {section}, if you are unsure which attribute to use.',
        {
          attribute: <code>uid</code>,
          section: <i>{translate('User Login Test')}</i>,
        },
      )}
    </span>
  ),
  userFullNameAttribute: (
    <span>
      {translate('Which LDAP attribute to use for the full name of a synchronized user, e.g. {attribute}.', {
        attribute: <code>cn</code>,
      })}
    </span>
  ),
  userUniqueIdAttribute: (
    <span>
      {translate('Which LDAP attribute to use for the ID of a synchronized user, e.g. {attribute}.', {
        attribute: <code>entryUUID</code>,
      })}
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
  emailAttributes: (
    <span>
      {translate(
        "Which LDAP attribute to use for the user's email address, e.g. {attribute}. You can specify multiple attributes, type {tab} or {enter} to accept your value.",
        {
          attribute: <code>mail</code>,
          tab: <kbd>{translate('Tab')}</kbd>,
          enter: <kbd>{translate('Enter')}</kbd>,
        },
      )}
    </span>
  ),
});

const INITIAL_VALUES: Partial<WizardFormValues> = {
  title: AUTH_BACKEND_META.serviceTitle,
  serverHost: 'localhost',
  serverPort: 636,
  transportSecurity: 'tls',
  userFullNameAttribute: 'cn',
  emailAttributes: ['mail', 'rfc822Mailbox'],
  userNameAttribute: 'uid',
  userUniqueIdAttribute: 'entryUUID',
  verifyCertificates: true,
};

const BackendCreate = () => {
  const enterpriseGroupSyncPlugin = getEnterpriseGroupSyncPlugin();
  const { help: groupSyncHelp = {}, initialValues: initialGroupSyncValues = {} } =
    enterpriseGroupSyncPlugin?.wizardConfig?.ldap ?? {};
  const help = { ...getHelp(), ...groupSyncHelp };
  const initialValues = { ...INITIAL_VALUES, ...initialGroupSyncValues };

  return (
    <DocumentTitle title={translate('Create LDAP Authentication Service')}>
      <WizardPageHeader />
      <BackendWizard
        onSubmit={handleCreate}
        help={help}
        authBackendMeta={AUTH_BACKEND_META}
        initialValues={initialValues}
      />
    </DocumentTitle>
  );
};

export default BackendCreate;
