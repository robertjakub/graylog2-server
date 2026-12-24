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
import { Formik, Form } from 'formik';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import useProductName from 'brand-customization/useProductName';
import { FormikInput, Space } from 'preflight/components/common';
import Button from 'components/bootstrap/Button';
import fetch from 'logic/rest/FetchProvider';
import { qualifyUrl } from 'util/URLUtils';
import UserNotification from 'util/UserNotification';
import useTranslation from 'i18n/useTranslation';
import { QUERY_KEY as DATA_NODES_CA_QUERY_KEY } from 'preflight/hooks/useDataNodesCA';

type FormValues = {};

const createCA = (caData: FormValues) => fetch('POST', qualifyUrl('/api/ca/create'), caData, false);

const CACreateForm = () => {
  const productName = useProductName();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { mutateAsync: onCreateCA } = useMutation({
    mutationFn: createCA,

    onSuccess: () => {
      UserNotification.success(t('CA created successfully'));
      queryClient.invalidateQueries({ queryKey: DATA_NODES_CA_QUERY_KEY });
    },

    onError: (error) => {
      UserNotification.error(t('CA creation failed with error: {error}', { error }));
    },
  });

  const onSubmit = (formValues: FormValues) => onCreateCA(formValues).catch(() => {});

  return (
    <div>
      <p>
        {t(
          'Here you can quickly create a new certificate authority. All you need to do is to click on the “Create CA” button. The CA should only be used to secure your {product} data nodes.',
          { product: productName },
        )}
      </p>
      <Space h="xs" />
      <Formik
        initialValues={{ organization: `${productName} CA` }}
        onSubmit={(formValues: FormValues) => onSubmit(formValues)}>
        {({ isSubmitting, isValid }) => (
          <Form>
            <FormikInput
              placeholder={t('Organization Name')}
              name="organization"
              label={t('Organization Name')}
              required
            />
            <Space h="md" />
            <Button bsStyle="info" disabled={isSubmitting || !isValid} type="submit">
              {isSubmitting ? t('Creating CA...') : t('Create CA')}
            </Button>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default CACreateForm;
