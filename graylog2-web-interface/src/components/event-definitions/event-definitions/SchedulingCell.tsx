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
import React, { useState } from 'react';
import moment from 'moment';
import styled, { css } from 'styled-components';
import { useQueryClient } from '@tanstack/react-query';

import { describeExpression } from 'util/CronUtils';
import { ConfirmDialog, OverlayTrigger, Icon, Timestamp } from 'components/common';
import Button from 'components/bootstrap/Button';
import {
  clearNotificationQueue,
  EVENT_DEFINITIONS_QUERY_KEY,
} from 'components/event-definitions/hooks/useEventDefinitions';
import { translate } from 'i18n/translate';

import getHeldBackReason from './getHeldBackReason';

import type { Scheduler, EventDefinition } from '../event-definitions-types';

type Props = {
  definition: EventDefinition;
};

const DetailTitle = styled.dt`
  float: left;
  clear: left;
`;

const DetailValue = styled.dd(
  ({ theme }) => css`
    margin-left: 180px;
    overflow-wrap: break-word;

    &:not(:last-child) {
      border-bottom: 1px solid ${theme.colors.variant.lightest.default};
      margin-bottom: 5px;
      padding-bottom: 5px;
    }
  `,
);

const DetailsOverlayTrigger = styled(OverlayTrigger)`
  vertical-align: bottom;
`;

const getTimeRange = (scheduler: Scheduler) => {
  const from = scheduler?.data?.timerange_from;
  const to = scheduler?.data?.timerange_to;

  return (
    <>
      <DetailTitle>{translate('Next time range:')}</DetailTitle>
      <DetailValue>
        <Timestamp dateTime={from} /> <Icon name="arrow_circle_right" /> <Timestamp dateTime={to} />
      </DetailValue>
    </>
  );
};

const describeSchedule = (isCron: boolean, value: number | string) => {
  if (isCron) {
    const cronDescription = describeExpression(value as string);

    // Lower case the A in At or the E in Every
    return cronDescription.charAt(0).toLowerCase() + cronDescription.slice(1);
  }

  return `every ${moment
    .duration(value)
    .format('d [days] h [hours] m [minutes] s [seconds]', { trim: 'all', usePlural: false })}`;
};

const detailsPopover = (scheduler: Scheduler, clearNotifications: () => void) => {
  const heldBack = getHeldBackReason(scheduler);

  return (
    <dl>
      <DetailTitle>{translate('Status:')}</DetailTitle>
      <DetailValue>{scheduler.status}</DetailValue>
      {heldBack && (
        <>
          <DetailTitle>{heldBack.label}:</DetailTitle>
          <DetailValue>{heldBack.description}</DetailValue>
        </>
      )}
      {scheduler.triggered_at && (
        <>
          <DetailTitle>{translate('Last execution:')}</DetailTitle>
          <DetailValue>
            <Timestamp dateTime={scheduler.triggered_at} />
          </DetailValue>
        </>
      )}
      {scheduler.next_time && (
        <>
          <DetailTitle>{translate('Next execution:')}</DetailTitle>
          <DetailValue>
            <Timestamp dateTime={scheduler.next_time} />
          </DetailValue>
        </>
      )}
      {getTimeRange(scheduler)}
      <DetailTitle>{translate('Queued notifications:')}</DetailTitle>
      <DetailValue>
        {scheduler.queued_notifications}
        {scheduler.queued_notifications > 0 && (
          <Button bsStyle="link" bsSize="xsmall" onClick={() => clearNotifications()}>
            {translate('clear')}
          </Button>
        )}
      </DetailValue>
    </dl>
  );
};

const SchedulingInfo = ({
  executeEveryMs,
  searchWithinMs,
  useCronScheduling,
  cronExpression,
  scheduler,
  title,
  clearNotifications,
}: {
  executeEveryMs: number;
  searchWithinMs: number;
  useCronScheduling: boolean;
  cronExpression: string;
  scheduler: Scheduler;
  title: string;
  clearNotifications: () => void;
}) => {
  const executeEveryFormatted = describeSchedule(
    useCronScheduling,
    useCronScheduling ? cronExpression : executeEveryMs,
  );
  const searchWithinFormatted = moment
    .duration(searchWithinMs)
    .format('d [days] h [hours] m [minutes] s [seconds]', { trim: 'all' });
  const searchWithinMessage = searchWithinMs ? `, searching within the last ${searchWithinFormatted}.` : '.';

  return (
    <>
      {`Runs ${executeEveryFormatted}${searchWithinMessage} `}
      <DetailsOverlayTrigger
        trigger="click"
        rootClose
        placement="left"
        title={translate('{title} details.', { title })}
        overlay={detailsPopover(scheduler, clearNotifications)}
        width={500}>
        <Icon name="info" title={translate('{title} details.', { title })} bsStyle={'info'} />
      </DetailsOverlayTrigger>
    </>
  );
};

const SchedulingCell = ({ definition }: Props) => {
  const queryClient = useQueryClient();
  const [pendingClearDefinition, setPendingClearDefinition] = useState<EventDefinition | undefined>(undefined);

  if (!definition?.config?.search_within_ms && !definition?.config?.execute_every_ms) {
    return <>{translate('Not Scheduled.')}</>;
  }

  const clearNotifications = (eventDefinition: EventDefinition) => () => {
    setPendingClearDefinition(eventDefinition);
  };

  const _clearNotificationQueue = () => {
    const eventDefinition = pendingClearDefinition;

    setPendingClearDefinition(undefined);
    if (eventDefinition) {
      clearNotificationQueue(eventDefinition).then(
        () => queryClient.invalidateQueries({ queryKey: EVENT_DEFINITIONS_QUERY_KEY }),
        () => {
          // Error feedback is handled by `clearNotificationQueue` itself.
        },
      );
    }
  };

  const {
    title,
    config: {
      search_within_ms: searchWithinMs,
      execute_every_ms: executeEveryMs,
      use_cron_scheduling: useCronScheduling,
      cron_expression: cronExpression,
    },
    scheduler,
  } = definition;

  return (
    <>
      <SchedulingInfo
      executeEveryMs={executeEveryMs}
      searchWithinMs={searchWithinMs}
      useCronScheduling={useCronScheduling}
      cronExpression={cronExpression}
      title={title}
      scheduler={scheduler}
        clearNotifications={clearNotifications(definition)}
      />
      {pendingClearDefinition && (
        <ConfirmDialog
          title={translate('Clear queued notifications')}
          show
          onConfirm={_clearNotificationQueue}
          onCancel={() => setPendingClearDefinition(undefined)}>
          {translate('Are you sure you want to clear queued notifications for "{title}"?', {
            title: pendingClearDefinition.title,
          })}
        </ConfirmDialog>
      )}
    </>
  );
};

export default SchedulingCell;
