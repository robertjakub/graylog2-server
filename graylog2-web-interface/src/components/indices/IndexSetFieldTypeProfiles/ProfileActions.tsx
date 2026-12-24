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

import { Button, ButtonToolbar, DeleteMenuItem, MenuItem } from 'components/bootstrap';
import Routes from 'routing/Routes';
import useHistory from 'routing/useHistory';
import { LinkContainer } from 'components/common';
import { MoreActions } from 'components/common/EntityDataTable';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import useProfileMutations from 'components/indices/IndexSetFieldTypeProfiles/hooks/useProfileMutations';
import type { IndexSetFieldTypeProfile } from 'components/indices/IndexSetFieldTypeProfiles/types';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import { translate } from 'i18n/translate';

const ProfileActions = ({ profile }: { profile: IndexSetFieldTypeProfile }) => {
  const { id: profileId, name: profileName, description, customFieldMappings } = profile;
  const { deselectEntity } = useSelectedEntities();
  const { deleteProfile } = useProfileMutations();
  const { pushWithState } = useHistory();
  const sendTelemetry = useSendTelemetry();

  const onDuplicate = () => {
    sendTelemetry(TELEMETRY_EVENT_TYPE.INDEX_SET_FIELD_TYPE_PROFILE.DUPLICATE_RAN, {
      app_action_value: { mappingsQuantity: customFieldMappings.length },
    });

    pushWithState(Routes.SYSTEM.INDICES.FIELD_TYPE_PROFILES.CREATE, {
      name: `${profileName} (COPY)`,
      description,
      customFieldMappings,
    });
  };

  const onDelete = () => {
     
    if (
      window.confirm(
        translate('You are about to delete profile: "{profileName}". Are you sure?', { profileName }),
      )
    ) {
      deleteProfile(profileId).then(() => {
        deselectEntity(profileId);
      });
    }
  };

  return (
    <ButtonToolbar>
      <LinkContainer to={Routes.SYSTEM.INDICES.FIELD_TYPE_PROFILES.edit(profileId)}>
        <Button bsSize="xs">{translate('Edit')}</Button>
      </LinkContainer>
      <MoreActions>
        <MenuItem onSelect={onDuplicate}>{translate('Duplicate')}</MenuItem>
        <DeleteMenuItem onSelect={onDelete} />
      </MoreActions>
    </ButtonToolbar>
  );
};

export default ProfileActions;
