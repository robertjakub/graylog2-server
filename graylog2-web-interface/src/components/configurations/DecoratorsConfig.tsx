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
import React, { useCallback, useMemo, useState } from 'react';
import groupBy from 'lodash/groupBy';
import { useQuery } from '@tanstack/react-query';

import { SearchDecorators } from '@graylog/server-api';

import { Button } from 'components/bootstrap';
import { IfPermitted } from 'components/common';
import Spinner from 'components/common/Spinner';
import type { Stream } from 'logic/streams/types';
import { fetchStreams } from 'api/streams';
import UserNotification from 'util/UserNotification';
import DecoratorList from 'views/components/messagelist/decorators/DecoratorList';
import type { Decorator, DecoratorType } from 'views/components/messagelist/decorators/Types';
import { defaultCompare } from 'logic/DefaultCompare';
import useTranslation from 'i18n/useTranslation';

import DecoratorsConfigUpdate from './decorators/DecoratorsConfigUpdate';
import { DEFAULT_SEARCH_ID } from './decorators/StreamSelect';
import DecoratorsUpdater from './decorators/DecoratorsUpdater';
import formatDecorator from './decorators/FormatDecorator';

const DecoratorsConfig = () => {
  const { t } = useTranslation();
  const { data: streams, isLoading: streamsLoading } = useQuery<Array<Stream>>({
    queryKey: ['streamsMap'],
    queryFn: () => fetchStreams(),
  });
  const { data: types, isLoading: typesLoading } = useQuery<{ [key: string]: DecoratorType }>({
    queryKey: ['decorators', 'types'],
    queryFn: () => SearchDecorators.getAvailable(),
  });
  const {
    data: decorators,
    isLoading: decoratorsLoading,
    refetch: refetchDecorators,
  } = useQuery<Array<Decorator>>({
    queryKey: ['decorators', 'list'],
    queryFn: () => SearchDecorators.get(),
  });
  const [showConfigModal, setShowConfigModal] = useState(false);
  const streamsMap = useMemo(() => Object.fromEntries(streams?.map((s) => [s.id, s] as const) ?? []), [streams]);

  const openModal = useCallback(() => setShowConfigModal(true), []);
  const closeModal = useCallback(() => setShowConfigModal(false), []);

  const onSave = useCallback(
    (newDecorators: Array<Decorator>) =>
      DecoratorsUpdater(newDecorators, decorators)
        .then(
          () => UserNotification.success(t('Updated decorators configuration.'), t('Success!')),
          (error) =>
            UserNotification.error(
              t('Unable to save new decorators: {error}', { error }),
              t('Saving decorators failed'),
            ),
        )
        .then(() => refetchDecorators())
        .then(closeModal),
    [closeModal, decorators, refetchDecorators, t],
  );

  const decoratorMap = useMemo(() => {
    if (typesLoading || decoratorsLoading) {
      return <Spinner />;
    }

    if (!decorators || decorators.length === 0) {
      return <i>{t('No decorators currently configured.')}</i>;
    }

    const decoratorsGroupedByStream = groupBy(decorators, (decorator) => decorator.stream || DEFAULT_SEARCH_ID);

    return Object.entries(decoratorsGroupedByStream)
      .map(
        ([id, _decorators]) =>
          [
            streamsMap[id]?.title ?? id,
            _decorators
              .sort((d1, d2) => d1.order - d2.order)
              .map((decorator) => formatDecorator(decorator, _decorators, types)),
          ] as const,
      )
      .sort((entry1, entry2) => defaultCompare(entry1[0], entry2[0]))
      .map(([streamName, _decorators]) => (
        <>
          <dt>{streamName}</dt>
          <dd>
            <DecoratorList decorators={_decorators} disableDragging />
          </dd>
        </>
      ));
  }, [decorators, decoratorsLoading, streamsMap, t, types, typesLoading]);

  if (streamsLoading || typesLoading || decoratorsLoading) {
    return <Spinner />;
  }

  return (
    <div>
      <h2>{t('Decorators Configuration')}</h2>
      <p>{t('These are the currently configured decorators grouped by stream:')}</p>
      <p>{decoratorMap}</p>
      <IfPermitted permissions="decorators:edit">
        <Button bsStyle="info" bsSize="xs" onClick={openModal}>
          {t('Edit configuration')}
        </Button>
      </IfPermitted>
      <DecoratorsConfigUpdate
        show={showConfigModal}
        streams={streams}
        decorators={decorators}
        onCancel={closeModal}
        onSave={onSave}
        types={types}
      />
    </div>
  );
};

export default DecoratorsConfig;
