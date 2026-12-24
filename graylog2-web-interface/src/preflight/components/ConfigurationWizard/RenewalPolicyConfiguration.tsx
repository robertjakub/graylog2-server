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
import { Formik, Form, Field } from 'formik';
import styled from 'styled-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import moment from 'moment';

import { Title, Space, Group, NumberInput, Input } from 'preflight/components/common';
import Button from 'components/bootstrap/Button';
import UserNotification from 'util/UserNotification';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';
import fetch from 'logic/rest/FetchProvider';
import { qualifyUrl } from 'util/URLUtils';
import Select from 'preflight/components/common/Select';
import { QUERY_KEY as RENEWAL_POLICY_QUERY_KEY } from 'preflight/hooks/useRenewalPolicy';

type FormValues = {
  renewal_policy: 'Automatic' | 'Manual';
  lifetime_value: number;
  lifetime_unit: 'hours' | 'days' | 'months' | 'years';
};

const createPolicy = ({ renewal_policy, lifetime_unit, lifetime_value }: FormValues) => {
  const lifetime = moment.duration(lifetime_value, lifetime_unit);
  const payload = {
    mode: renewal_policy,
    certificate_lifetime: lifetime.toISOString(),
  };

  return fetch('POST', qualifyUrl('/api/renewal_policy'), payload, false);
};

const StyledForm = styled(Form)`
  > div:not(:last-child) {
    margin-bottom: 10px;
  }
`;

const MINIMUM_LIFETIME = moment.duration(2, 'hours');

const validateForm = (formValues: FormValues) => {
  const duration = moment.duration(formValues.lifetime_value, formValues.lifetime_unit);

  return duration.subtract(MINIMUM_LIFETIME).asMilliseconds() < 0
    ? { lifetime_value: translate('Must be at least {lifetime}', { lifetime: MINIMUM_LIFETIME.humanize() }) }
    : {};
};

// `value` is the moment duration unit sent to the server; only `label` is display text.
const UNIT_OPTIONS = [
  { label: 'Hour(s)', value: 'hours' },
  { label: 'Day(s)', value: 'days' },
  { label: 'Month(s)', value: 'months' },
  { label: 'Year(s)', value: 'years' },
];

const defaultFormValues = {
  renewal_policy: 'Automatic',
  lifetime_value: 30,
  lifetime_unit: 'days',
};

const RenewalPolicyConfiguration = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const { mutateAsync: onCreateRenewalPolicy } = useMutation({
    mutationFn: createPolicy,

    onSuccess: () => {
      UserNotification.success(t('Renewal policy created successfully'));
      queryClient.invalidateQueries({ queryKey: RENEWAL_POLICY_QUERY_KEY });
    },

    onError: (error) => {
      UserNotification.error(t('Renewal policy creation failed with error: {error}', { error }));
    },
  });

  const onSubmit = (formValues: FormValues) => onCreateRenewalPolicy(formValues).catch(() => {});

  return (
    <>
      <Title order={3}>{t('Configure Renewal Policy')}</Title>
      <p>
        {t(
          'In this step you can configure if certificates which are close to expiration should be renewed automatically.',
        )}
        <br />
        {t(
          'If you choose manual renewal, a system notification will show up when the expiration date is near, requiring you to confirm renewal.',
        )}
      </p>
      <Space h="md" />
      <Formik
        initialValues={defaultFormValues}
        onSubmit={(formValues: FormValues) => onSubmit(formValues)}
        validate={validateForm}>
        {({ isSubmitting, isValid, setFieldValue, errors }) => (
          <StyledForm>
            <Field name="renewal_policy">
              {({ field: { value, name } }) => (
                <Select
                  placeholder={t('Select Renewal Policy')}
                  data={[
                    { value: 'Automatic', label: t('Automatic') },
                    { value: 'Manual', label: t('Manual') },
                  ]}
                  required
                  value={value}
                  onChange={(newPolicy) => setFieldValue(name, newPolicy)}
                  label={t('Renewal Policy')}
                />
              )}
            </Field>
            <Input.Label required>{t('Certificate lifetime')}</Input.Label>
            <Group>
              <Field name="lifetime_value">
                {({ field: { name, value } }) => (
                  <NumberInput
                    value={value}
                    onChange={(newValue) => setFieldValue(name, newValue)}
                    required
                    placeholder={t('Enter lifetime')}
                    step={1}
                  />
                )}
              </Field>
              <Field name="lifetime_unit">
                {({ field: { name, value } }) => (
                  <Select
                    placeholder={t('Select Unit')}
                    data={UNIT_OPTIONS.map((option) => ({ label: t(option.label), value: option.value }))}
                    required
                    value={value}
                    onChange={(unit) => setFieldValue(name, unit)}
                  />
                )}
              </Field>
            </Group>
            {errors?.lifetime_value && <Input.Error>{errors?.lifetime_value}</Input.Error>}
            <Button disabled={isSubmitting || !isValid} type="submit">
              {isSubmitting ? t('Creating policy...') : t('Create policy')}
            </Button>
          </StyledForm>
        )}
      </Formik>
    </>
  );
};

export default RenewalPolicyConfiguration;
