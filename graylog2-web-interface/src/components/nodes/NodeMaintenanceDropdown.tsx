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

import { LinkContainer, IfPermitted } from 'components/common';
import { ButtonGroup, DropdownButton, MenuItem } from 'components/bootstrap';
import Routes from 'routing/Routes';
import HideOnCloud from 'util/conditional/HideOnCloud';
import { translate } from 'i18n/translate';

type Props = {
  node: any;
};

const NodeMaintenanceDropdown = ({ node }: Props) => (
  <ButtonGroup>
    <DropdownButton bsStyle="info" bsSize="lg" title={translate('Actions')} id="node-maintenance-actions" pullRight>
      <IfPermitted permissions="threads:dump">
        <LinkContainer to={Routes.SYSTEM.THREADDUMP(node.node_id)}>
          <MenuItem>{translate('Get thread dump')}</MenuItem>
        </LinkContainer>
      </IfPermitted>

      <IfPermitted permissions="processbuffer:dump">
        <LinkContainer to={Routes.SYSTEM.PROCESSBUFFERDUMP(node.node_id)}>
          <MenuItem>{translate('Get process-buffer dump')}</MenuItem>
        </LinkContainer>
      </IfPermitted>

      <LinkContainer to={Routes.SYSTEM.METRICS(node.node_id)}>
        <MenuItem>{translate('Metrics')}</MenuItem>
      </LinkContainer>

      <HideOnCloud>
        <IfPermitted permissions="loggers:read">
          <LinkContainer to={Routes.SYSTEM.LOGGING}>
            <MenuItem>{translate('Configure internal logging')}</MenuItem>
          </LinkContainer>
        </IfPermitted>
      </HideOnCloud>
    </DropdownButton>
  </ButtonGroup>
);

export default NodeMaintenanceDropdown;
