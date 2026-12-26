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
import styled, { css } from 'styled-components';

import { Button } from 'components/bootstrap';
import useReportRenderComplete from 'views/components/widgets/useReportRenderComplete';
import { UPDATE_WIDGET_BTN_TEXT } from 'views/components/widgets/SaveOrCancelButtons';
import { UPDATE_WIDGET_PREVIEW_BTN_TEXT } from 'views/components/aggregationwizard/ElementsConfigurationActions';
import useTranslation from 'i18n/useTranslation';

import { useIsInteractiveMode } from '../contexts/InteractiveContext';

type Props = {
  toggleEdit: () => void;
  editing?: boolean;
};

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: inherit;
`;

const SpacedHeading = styled.h2(
  ({ theme }) => css`
    margin-bottom: ${theme.spacings.sm};
  `,
);

const EmptyAggregationContent = ({ toggleEdit, editing = false }: Props) => {
  const { t } = useTranslation();
  useReportRenderComplete();

  const interactive = useIsInteractiveMode();
  const text = editing ? (
    <p>
      {t('You are now editing the widget.')}
      <br />
      {t('To see results, add at least one metric. You can group data by adding rows/columns.')}
      <br />
      {t('You can preview widget search results by clicking on "{button}".', {
        button: UPDATE_WIDGET_PREVIEW_BTN_TEXT,
      })}
      <br />
      {t('To finish, click "{button}" to save, "{cancel}" to abandon changes.', {
        button: t(UPDATE_WIDGET_BTN_TEXT),
        cancel: t('Cancel'),
      })}
    </p>
  ) : (
    <p>
      {t('Please {action} the widget to see results here.', {
        action: interactive ? (
          <Button bsStyle="info" onClick={toggleEdit}>
            {t('Edit')}
          </Button>
        ) : (
          t('edit')
        ),
      })}
    </p>
  );

  return (
    <Container>
      <div>
        <SpacedHeading>{t('Empty Aggregation')}</SpacedHeading>

        {text}
      </div>
    </Container>
  );
};

export default EmptyAggregationContent;
