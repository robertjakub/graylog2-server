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
import { useQueryClient } from '@tanstack/react-query';

import { SystemIndexRanges } from '@graylog/server-api';

import HideOnCloud from 'util/conditional/HideOnCloud';
import { defaultOnError } from 'util/conditional/onError';
import NumberUtils from 'util/NumberUtils';
import { Col, Row, Button } from 'components/bootstrap';
import { ConfirmDialog, Spinner } from 'components/common';
import IndexRangeSummary from 'components/indices/IndexRangeSummary';
import ShardMeter from 'components/indices/ShardMeter';
import ShardRoutingOverview from 'components/indices/ShardRoutingOverview';
import type { IndexInfo } from 'hooks/useIndices';
import type { IndexRange } from 'hooks/useIndexerOverview';
import { INDICES_QUERY_KEY, deleteIndex } from 'hooks/useIndices';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type Props = {
  index: IndexInfo;
  indexName: string;
  indexRange?: IndexRange;
  indexSetId?: string;
  isDeflector: boolean;
};

const IndexDetails = ({ index, indexName, indexRange = undefined, indexSetId = undefined, isDeflector }: Props) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [confirmAction, setConfirmAction] = useState<'recalculate' | 'delete' | undefined>(undefined);

  const _invalidate = useCallback(() => queryClient.invalidateQueries({ queryKey: INDICES_QUERY_KEY }), [queryClient]);

  const _onRecalculateIndex = useCallback(() => setConfirmAction('recalculate'), []);

  const _onDeleteIndex = useCallback(() => setConfirmAction('delete'), []);

  const _recalculateIndex = useCallback(() => {
    setConfirmAction(undefined);
    defaultOnError(
      SystemIndexRanges.rebuildIndex(indexName),
      translate('Could not create a job to start index ranges recalculation for {indexName}', { indexName }),
      translate('Error starting index ranges recalculation for {indexName}', { indexName }),
    ).then(() => {
      if (indexSetId) {
        _invalidate();
      }
    });
  }, [indexName, indexSetId, _invalidate]);

  const _deleteIndex = useCallback(() => {
    setConfirmAction(undefined);
    deleteIndex(indexName).then(() => {
      if (indexSetId) {
        _invalidate();
      }
    });
  }, [indexName, indexSetId, _invalidate]);

  const actionButtons = useMemo(() => {
    if (isDeflector) {
      return (
        <span>
          <Button bsStyle="danger" bsSize="xs" disabled>
            {t('Active write index cannot be deleted')}
          </Button>
        </span>
      );
    }

    return (
      <span>
        <Button bsStyle="warning" bsSize="xs" onClick={_onRecalculateIndex}>
          {t('Recalculate index ranges')}
        </Button>{' '}
        <Button bsStyle="danger" bsSize="xs" onClick={_onDeleteIndex}>
          {t('Delete index')}
        </Button>
      </span>
    );
  }, [isDeflector, _onDeleteIndex, _onRecalculateIndex, t]);

  if (!index || !index.all_shards) {
    return <Spinner />;
  }

  return (
    <div className="index-info">
      <IndexRangeSummary indexRange={indexRange} />{' '}
      <HideOnCloud>
        {t('{segments} segments, {contexts} open search contexts, {deleted} deleted messages', {
          segments: NumberUtils.formatNumber(index.all_shards.segments),
          contexts: NumberUtils.formatNumber(index.all_shards.open_search_contexts),
          deleted: NumberUtils.formatNumber(index.all_shards.documents.deleted),
        })}
        <Row style={{ marginBottom: '10' }}>
          <Col md={4} className="shard-meters">
            <ShardMeter title={t('Primary shard operations')} shardMeter={index.primary_shards} />
          </Col>
          <Col md={4} className="shard-meters">
            <ShardMeter title={t('Total shard operations')} shardMeter={index.all_shards} />
          </Col>
        </Row>
        <ShardRoutingOverview routing={index.routing} indexName={indexName} />
      </HideOnCloud>
      <hr style={{ marginBottom: '5', marginTop: '10' }} />
      {actionButtons}
      {confirmAction && (
        <ConfirmDialog
          title={confirmAction === 'delete' ? t('Delete index') : t('Recalculate index ranges')}
          show
          btnConfirmStyle={confirmAction === 'delete' ? 'danger' : 'primary'}
          onConfirm={confirmAction === 'delete' ? _deleteIndex : _recalculateIndex}
          onCancel={() => setConfirmAction(undefined)}>
          {confirmAction === 'delete'
            ? t('Really delete index {indexName}?', { indexName })
            : t('Really recalculate the index ranges for index {indexName}?', { indexName })}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default IndexDetails;
