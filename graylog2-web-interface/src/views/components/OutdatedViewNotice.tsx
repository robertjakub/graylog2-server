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

import { Button } from 'components/bootstrap';
import { translate } from 'i18n/translate';

type Props = {
  viewTypeLabel: string;
  reload?: () => void;
};

const defaultReload = () => window.location.reload();

const OutdatedViewNotice = ({ viewTypeLabel, reload = defaultReload }: Props) => (
  <>
    {translate('A newer version of this {view} was saved. {reload} to see it.', {
      view: viewTypeLabel,
      reload: (
        <Button bsStyle="link" bsSize="xsmall" onClick={() => reload()}>
          {translate('Reload the page')}
        </Button>
      ),
    })}
  </>
);

export default OutdatedViewNotice;
