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

import { Alert } from 'components/bootstrap';
import useProductName from 'brand-customization/useProductName';
import useTranslation from 'i18n/useTranslation';

const JwtAuthenticationInfo = () => {
  const { t } = useTranslation();
  const productName = useProductName();

  return (
    <Alert bsStyle="info" title={t('JWT authentication')}>
      <p>
        {t(
          'Depending on how you secured your existing cluster, some preliminary changes are needed to the security configuration. We use JWT authentication to access OpenSearch from {product}. In the next step, you have to manually enable JWT authentication in your existing OpenSearch cluster to make sure the data can be accessed in the data node.',
          { product: productName },
        )}
      </p>
      <p>
        {t('To do this, you should add the following snippet to your')}{' '}
        <code>{t('opensearch-security/config.yml')}</code>
      </p>
      <pre>
        {`jwt_auth_domain:
          description: "Authenticate via Json Web Token"
          http_enabled: true
          transport_enabled: true
          order: 1
          http_authenticator:
            type: jwt
            challenge: false
            config:
              signing_key: "base64 encoded HMAC key or public RSA/ECDSA pem key"
              jwt_header: "Authorization"
              jwt_url_parameter: null
              roles_key: "os_roles"
              subject_key: null
          authentication_backend:
            type: noop`}
      </pre>
      <p>
        {t('Please replace the signing key with your {secret} in base64 encoding. To encode it, you can run', {
          secret: <code>{t('GRAYLOG_PASSWORD_SECRET')}</code>,
        })}
      </p>
      <pre>{t('echo "YOUR SECRET" | base64')}</pre>
    </Alert>
  );
};
export default JwtAuthenticationInfo;
