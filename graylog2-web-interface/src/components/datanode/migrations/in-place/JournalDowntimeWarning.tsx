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
import styled from 'styled-components';

import { translate } from 'i18n/translate';
import { Alert } from 'components/bootstrap';
import type { MigrationStepComponentProps } from 'components/datanode/Types';
import MigrationStepTriggerButtonToolbar from 'components/datanode/migrations/common/MigrationStepTriggerButtonToolbar';
import useProductName from 'brand-customization/useProductName';
import useTranslation from 'i18n/useTranslation';

import useJournalDowntimeSize from '../../hooks/useJournalDowntimeSize';
import MigrationError from '../common/MigrationError';

const DownsizeWarning = styled(Alert)`
  margin-top: 10px;
  margin-bottom: 5px;
`;

const JournalDowntimeWarning = ({ currentStep, onTriggerStep, hideActions }: MigrationStepComponentProps) => {
  const { t } = useTranslation();
  const productName = useProductName();
  const { data, error, isError } = useJournalDowntimeSize();

  return (
    <>
      <h3>{t('Journal downtime size warning')}</h3>
      <p>
        {t(
          'Please note that during migration data processing will stop on your {product} node, this will result in the journal growing in size.',
          { product: productName },
        )}
      </p>
      <p>{t('Therefore you might need to increase your journal volume size.')}</p>
      <p>
        {t('Your current journal size is: {size} and your current journal throughput is: {throughput}', {
          size: <b>{data.journal_size_MB} MB</b>,
          throughput: <b>{data.KBs_per_minute} KB/min</b>,
        })}
      </p>
      <p>
        {t('Your current maximum downtime for reconfiguring {product} to point to the data node is: {downtime}', {
          product: productName,
          downtime: <b>{data.max_downtime_duration}</b>,
        })}
      </p>
      {isError && (
        <MigrationError
          errorMessage={translate('There was an error while estimating your journal throughput: {error}', {
            error: error?.message,
          })}
        />
      )}
      <DownsizeWarning bsStyle="warning">
        {t('Please make sure your journal volume size is sufficient before proceeding.')}
      </DownsizeWarning>
      <MigrationStepTriggerButtonToolbar
        hidden={hideActions}
        nextSteps={currentStep.next_steps}
        onTriggerStep={onTriggerStep}
      />
    </>
  );
};

export default JournalDowntimeWarning;
