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

import { LinkContainer, PageHeader, DocumentTitle, Icon } from 'components/common';
import RolesOverview from 'components/roles/RolesOverview';
import Routes from 'routing/Routes';
import DocsHelper from 'util/DocsHelper';
import { Button, Row, Col, Alert } from 'components/bootstrap';
import DocumentationLink from 'components/support/DocumentationLink';
import useProductName from 'brand-customization/useProductName';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

const RolesOverviewPage = () => {
  const { t } = useTranslation();
  const productName = useProductName();

  return (
    <DocumentTitle title={t('Roles Overview')}>
      <PageHeader
        title={t('Roles Overview')}
        documentationLink={{
          title: translate('Permissions documentation'),
          path: DocsHelper.PAGES.USERS_ROLES,
        }}
        topActions={
          <LinkContainer to={Routes.SYSTEM.AUTHZROLES.OVERVIEW}>
            <Button bsStyle="info">{t('Roles Overview')}</Button>
          </LinkContainer>
        }>
        <span>
          {t(
            'Overview of all roles available in {product}. Roles allow granting capabilities to users, like creating dashboards or event definitions.',
            { product: productName },
          )}
        </span>
      </PageHeader>

      <Row className="content">
        <Col xs={12}>
          <Alert bsStyle="info" title={<>{t('Granting Permissions')}</>}>
            {t(
              'The built-in roles allow granting capabilities to users, like creating dashboards or viewing the archive catalog. But they do not grant permissions for a specific dashboard or stream. It is also not possible to create an own role. Granting permissions for a specific entity can be done by using its {shareButton} button. You can find the button e.g. on the entities overview page. If you want to grant permissions for an entity to multiple users at once, you can use teams. Learn more in the {link}.',
              {
                shareButton: (
                  <b>
                    <Icon name="person_add" /> {t('Share')}
                  </b>
                ),
                link: <DocumentationLink page={DocsHelper.PAGES.PERMISSIONS} text={t('documentation')} />,
              },
            )}
          </Alert>
        </Col>
      </Row>

      <RolesOverview />
    </DocumentTitle>
  );
};

export default RolesOverviewPage;
