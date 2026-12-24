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
import styled, { css } from 'styled-components';

import { translate } from 'i18n/translate';

type Props = {
  gracePeriod: string;
};

const Wrapper = styled.div(
  ({ theme }) => css`
    margin-bottom: ${theme.spacings.md};
    overflow: auto;
  `,
);

const StyledDefList = styled.dl.attrs({ className: 'deflist' })(
  ({ theme }) => css`
    &&.deflist {
      dd {
        padding-left: ${theme.spacings.md};
        display: table-cell;
      }
    }
  `,
);

const GlobalProcessingView = ({ gracePeriod }: Props) => (
  <Wrapper>
    <h2>{translate('Global Processing Rules Configuration')}</h2>
    <p>
      {translate(
        'Global Processing Rules are applied after receipt by an Input, and before processing rules applied by Message Processors.',
      )}
    </p>
    <StyledDefList>
      <dt>{translate('Future Timestamp Normalization:')}</dt>
      <dd>{gracePeriod ? translate('Enabled') : translate('Disabled')}</dd>
      <dt>{translate('Grace Period:')}</dt>
      <dd>{gracePeriod}</dd>
    </StyledDefList>
  </Wrapper>
);

export default GlobalProcessingView;
