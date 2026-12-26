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
import styled, { css } from 'styled-components';

import { Table, Button } from 'components/bootstrap';
import { Icon } from 'components/common';
import { translate } from 'i18n/translate';

import styles from './CommonFieldValueProviderSummary.css';

// Replaces the &nbsp; that separated the chevron icon from the toggle text
const ChevronIcon = styled(Icon)(
  ({ theme }) => css`
    margin-right: ${theme.spacings.xxs};
  `,
);

type Props = {
  fieldName: string;
  config: any;
  keys: any[];
  children: React.ReactElement;
};

const CommonFieldValueProviderSummary = ({ fieldName, config, keys, children }: Props) => {
  const [displayDetails, setDisplayDetails] = useState(false);

  const toggleDisplayDetails = () => {
    setDisplayDetails((prev) => !prev);
  };

  return (
    <dl className={styles.field}>
      <dt>{fieldName}</dt>
      <dd>
        <Button bsStyle="link" className="btn-text" bsSize="xsmall" onClick={toggleDisplayDetails}>
          <ChevronIcon name={`arrow_${displayDetails ? 'drop_down' : 'right'}`} />
          {displayDetails ? translate('Less details') : translate('More details')}
        </Button>
        {displayDetails && (
          <Table condensed className={styles.fixedTable}>
            <tbody>
              <tr>
                <td>{translate('Is Key?')}</td>
                <td>{keys.includes(fieldName) ? translate('Yes') : translate('No')}</td>
              </tr>
              <tr>
                <td>{translate('Data Type')}</td>
                <td>{config.data_type}</td>
              </tr>
              {children}
            </tbody>
          </Table>
        )}
      </dd>
    </dl>
  );
};

export default CommonFieldValueProviderSummary;
