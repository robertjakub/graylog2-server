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

import { useMutation } from '@tanstack/react-query';

import { SystemFieldTypes } from '@graylog/server-api';

import UserNotification from 'util/UserNotification';
import type { ChangeFieldTypeBody } from 'views/logic/fieldactions/ChangeFieldType/types';
import { translate } from 'i18n/translate';

const putFieldType = async ({ indexSetSelection, newFieldType, rotated, field }: ChangeFieldTypeBody) =>
  SystemFieldTypes.changeFieldType({
    index_sets: indexSetSelection,
    type: newFieldType,
    rotate: rotated,
    field: field,
  });

const usePutFieldTypeMutation = () => {
  const put = useMutation({
    mutationFn: putFieldType,

    onError: (errorThrown) => {
      UserNotification.error(
        translate('Changing the field type failed with status: {error}', { error: errorThrown }),
        translate('Could not change the field type'),
      );
    },

    onSuccess: () => {
      UserNotification.success(translate('The field type changed successfully'), translate('Success!'));
    },
  });

  return { putFieldTypeMutation: put.mutateAsync, isLoading: put.isPending };
};

export default usePutFieldTypeMutation;
