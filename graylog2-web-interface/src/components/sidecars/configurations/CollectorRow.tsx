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
import { useCallback, useState } from 'react';
import upperFirst from 'lodash/upperFirst';

import { ConfirmDialog, LinkContainer } from 'components/common';
import { ButtonToolbar, MenuItem, Button, DeleteMenuItem } from 'components/bootstrap';
import Routes from 'routing/Routes';
import OperatingSystemIcon from 'components/sidecars/common/OperatingSystemIcon';
import { MoreActions } from 'components/common/EntityDataTable';
import type { Collector, CollectorValidation } from 'components/sidecars/types';
import useTranslation from 'i18n/useTranslation';

import CopyCollectorModal from './CopyCollectorModal';

type Props = {
  collector: Collector;
  onClone: (collector: string, name: string, callback: () => void) => void;
  onDelete: (collector: Collector) => void;
  validateCollector: (collector: Collector) => Promise<CollectorValidation>;
};

const CollectorRow = ({ collector, onClone, onDelete, validateCollector }: Props) => {
  const { t } = useTranslation();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const handleDelete = useCallback(() => {
    setShowDeleteDialog(true);
  }, []);

  const _deleteCollector = useCallback(() => {
    setShowDeleteDialog(false);
    onDelete(collector);
  }, [collector, onDelete]);

  return (
    <tr>
      <td>{collector.name}</td>
      <td>
        <OperatingSystemIcon operatingSystem={collector.node_operating_system} />{' '}
        {upperFirst(collector.node_operating_system)}
      </td>
      <td>
        <ButtonToolbar>
          <LinkContainer to={Routes.SYSTEM.SIDECARS.EDIT_COLLECTOR(collector.id)}>
            <Button bsSize="xsmall">{t('Edit')}</Button>
          </LinkContainer>
          <MoreActions>
            <CopyCollectorModal collector={collector} validateCollector={validateCollector} copyCollector={onClone} />
            <MenuItem divider />
            <DeleteMenuItem onSelect={handleDelete} />
          </MoreActions>
        </ButtonToolbar>
        {showDeleteDialog && (
          <ConfirmDialog
            title={t('Delete collector')}
            show
            btnConfirmStyle="danger"
            onConfirm={_deleteCollector}
            onCancel={() => setShowDeleteDialog(false)}>
            {t('You are about to delete collector "{name}". Are you sure?', { name: collector.name })}
          </ConfirmDialog>
        )}
      </td>
    </tr>
  );
};

export default CollectorRow;
