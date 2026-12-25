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

import { Icon, Tooltip } from 'components/common';
import { translate } from 'i18n/translate';

type Props = {
  entityName: string;
  capabilityName: string;
};

const StyledIcon = styled(Icon)(
  ({ theme }) => css`
    margin-left: ${theme.spacings.xxs};
  `,
);

// Known shareable-entity types for the only capability wired up today ("view");
// each value is the en-US sentence key. Unknown capabilities or backend entity
// types fall through to the generic template below.
const VIEWABLE_ENTITY_KEYS: Record<string, string> = {
  stream: "You don't have permissions to view this stream.",
  dashboard: "You don't have permissions to view this dashboard.",
  search: "You don't have permissions to view this saved search.",
  search_filter: "You don't have permissions to view this search filter.",
  event_definition: "You don't have permissions to view this event definition.",
  event_procedure: "You don't have permissions to view this event procedure.",
  notification: "You don't have permissions to view this notification.",
  report: "You don't have permissions to view this report.",
  sigma_rule: "You don't have permissions to view this sigma rule.",
  user: "You don't have permissions to view this user.",
};

const RestrictedAccessTooltip = ({ entityName, capabilityName }: Props) => (
  <Tooltip
    label={
      capabilityName === 'view' && VIEWABLE_ENTITY_KEYS[entityName]
        ? translate(VIEWABLE_ENTITY_KEYS[entityName])
        : translate("You don't have permissions to {capability} this {entity}.", {
            capability: capabilityName,
            entity: entityName,
          })
    }>
    <StyledIcon size="xs" name="lock" />
  </Tooltip>
);

export default RestrictedAccessTooltip;
