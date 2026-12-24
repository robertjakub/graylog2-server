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
import type { List } from 'immutable';

import type Widget from 'views/logic/widgets/Widget';
import type View from 'views/logic/views/View';
import { defaultCompare } from 'logic/DefaultCompare';
import { Row, Alert } from 'components/bootstrap';
import IfDashboard from 'views/components/dashboard/IfDashboard';
import IfSearch from 'views/components/search/IfSearch';
import Select from 'components/common/Select';
import useTranslation from 'i18n/useTranslation';

const sortOptions = (options) => options.sort((option1, option2) => defaultCompare(option1.label, option2.label));

type Props = {
  selectWidget: (widget: Widget) => void;
  widgets: List<Widget>;
  view: View;
};

const WidgetSelection = ({ selectWidget, widgets, view }: Props) => {
  const { t } = useTranslation();
  const widgetOption = (widget) => ({ label: view.getWidgetTitleByWidget(widget), value: widget });
  const widgetOptions = sortOptions(widgets.map((widget) => widgetOption(widget)).toArray());

  return (
    <>
      <Row>
        <IfSearch>
          {t('The export will contain all messages for your current search.')}
          <br />
          {t('Please select a message table to adopt its fields. You can adjust all settings in the next step.')}
        </IfSearch>
        <IfDashboard>
          {t(
            'Please select the message table you want to export the search results for. You can adjust its fields in the next step.',
          )}
          <br />
          {t('Selecting a message table equals using the option "Export to CSV" in a message table action menu.')}
        </IfDashboard>
      </Row>
      {widgets.size !== 0 ? (
        <Row>
          <label htmlFor="widget-selection">{t('Select message table')}</label>
          <Select
            placeholder={t('Select message table')}
            onChange={selectWidget}
            options={widgetOptions}
            inputId="widget-selection"
          />
        </Row>
      ) : (
        <Row>
          <Alert bsStyle="warning">{t('You need to create a message table widget to export its result.')}</Alert>
        </Row>
      )}
    </>
  );
};

export default WidgetSelection;
