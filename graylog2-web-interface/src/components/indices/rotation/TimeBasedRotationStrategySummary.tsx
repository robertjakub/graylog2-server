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
import { translate } from 'i18n/translate';
import moment from 'moment';

import useTranslation from 'i18n/useTranslation';
import 'moment-duration-format';

type Props = {
  config: any;
};

const TimeBasedRotationStrategySummary = ({ config }: Props) => {
  const { t } = useTranslation();
  const humanizedPeriod = () => {
    const duration = moment.duration(config.rotation_period);

    return `${duration.format()}, ${duration.humanize()}`;
  };

  return (
    <div>
      <dl>
        <dt>{t('Index rotation strategy:')}</dt>
        <dd>{t('Index Time')}</dd>
        <dt>{t('Rotation period:')}</dt>
        <dd>
          {config.rotation_period} ({humanizedPeriod()})
        </dd>
        <dt>{t('Rotate empty index set:')}</dt>
        <dd>{config.rotate_empty_index_set ? translate('Yes') : translate('No')}</dd>
      </dl>
    </div>
  );
};

export default TimeBasedRotationStrategySummary;
