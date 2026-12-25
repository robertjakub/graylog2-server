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
import { useState } from 'react';

import { SystemIndexRanges } from '@graylog/server-api';

import { ButtonGroup, DropdownButton, MenuItem } from 'components/bootstrap';
import { ConfirmDialog } from 'components/common';
import IncompatibleIndicesModal from 'components/indices/IncompatibleIndicesModal';
import { translate } from 'i18n/translate';

const _recalculateAllIndexRange = () => {
  SystemIndexRanges.rebuild();
};

const AllIndicesMaintenanceDropdown = () => {
  const [showIncompatibleModal, setShowIncompatibleModal] = useState(false);
  const [showRecalculateDialog, setShowRecalculateDialog] = useState(false);

  return (
    <ButtonGroup>
      <DropdownButton bsStyle="info" title={translate('Maintenance')} id="indices-maintenance-actions" pullRight>
        <MenuItem eventKey="1" onClick={() => setShowRecalculateDialog(true)}>
          {translate('Cleanup & recalculate all index ranges')}
        </MenuItem>
        <MenuItem eventKey="4" onClick={() => setShowIncompatibleModal(true)}>
          {translate('Check index versions')}
        </MenuItem>
      </DropdownButton>
      {showIncompatibleModal && <IncompatibleIndicesModal show onClose={() => setShowIncompatibleModal(false)} />}
      {showRecalculateDialog && (
        <ConfirmDialog
          title={translate('Cleanup & recalculate all index ranges')}
          show
          onConfirm={() => {
            setShowRecalculateDialog(false);
            _recalculateAllIndexRange();
          }}
          onCancel={() => setShowRecalculateDialog(false)}>
          {translate('This will cleanup & recalculate all index ranges existing. Do you want to proceed?')}
        </ConfirmDialog>
      )}
    </ButtonGroup>
  );
};

export default AllIndicesMaintenanceDropdown;
