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
import { useQueryClient } from '@tanstack/react-query';

import { Alert, Button } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import IndexRangeSummary from 'components/indices/IndexRangeSummary';
import { INDICES_QUERY_KEY, reopenIndex, deleteIndex } from 'hooks/useIndices';
import { translate } from 'i18n/translate';

type ClosedIndexDetailsProps = {
  indexName: string;
  indexRange?: any;
};

const ClosedIndexDetails = ({ indexName, indexRange = undefined }: ClosedIndexDetailsProps) => {
  const queryClient = useQueryClient();

  const _invalidate = () => queryClient.invalidateQueries({ queryKey: INDICES_QUERY_KEY });

  const _onReopen = () => {
    reopenIndex(indexName).then(_invalidate);
  };

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const _onDeleteIndex = () => {
    setShowDeleteDialog(true);
  };

  const _deleteIndex = () => {
    setShowDeleteDialog(false);
    deleteIndex(indexName).then(_invalidate);
  };

  return (
    <div className="index-info">
      <IndexRangeSummary indexRange={indexRange} />
      <Alert bsStyle="info">
        {translate(
          'This index is closed. Index information is not available at the moment, please reopen the index and try again.',
        )}
      </Alert>
      <hr style={{ marginBottom: '5', marginTop: '10' }} />
      <Button bsStyle="warning" bsSize="xs" onClick={_onReopen}>
        {translate('Reopen index')}
      </Button>{' '}
      <Button bsStyle="danger" bsSize="xs" onClick={_onDeleteIndex}>
        {translate('Delete index')}
      </Button>
      {showDeleteDialog && (
        <ConfirmDialog
          title={translate('Delete index')}
          show
          btnConfirmStyle="danger"
          onConfirm={_deleteIndex}
          onCancel={() => setShowDeleteDialog(false)}>
          {translate('Really delete index {indexName}?', { indexName })}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default ClosedIndexDetails;
