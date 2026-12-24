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

import DocsHelper from 'util/DocsHelper';
import { Jumbotron } from 'components/bootstrap';
import DocumentationLink from 'components/support/DocumentationLink';
import IfDashboard from 'views/components/dashboard/IfDashboard';
import IfSearch from 'views/components/search/IfSearch';
import WidgetGrid from 'views/components/WidgetGrid';
import useWidgets from 'views/hooks/useWidgets';
import usePluggableUpsellWrapper from 'hooks/usePluggableUpsellWrapper';
import useTranslation from 'i18n/useTranslation';

const NoWidgetsInfo = () => {
  const { t } = useTranslation();
  const UpsellWrapper = usePluggableUpsellWrapper();

  return (
    <Jumbotron>
      <h2>
        <IfDashboard>{t('This dashboard has no widgets yet')}</IfDashboard>
        <IfSearch>{t('There are no widgets defined to visualize the search result')}</IfSearch>
      </h2>
      <br />
      <p>
        {t('Create a new widget by selecting a widget type in the left sidebar section "Create".')}
        <br />
      </p>
      <p>{t('A few tips for creating searches and dashboards')}</p>
      <ul>
        <li>
          <p>
            {t('1. Start with a {question} you want to answer. Define the problem you want to solve.', {
              question: <b>{t('question')}</b>,
            })}
          </p>
        </li>
        <li>
          <p>{t('2. {limit} the data to only the data points you want to see.', { limit: <b>{t('Limit')}</b> })}</p>
        </li>
        <li>
          <p>
            {t('3. {visualize} the data. Does it answer your question?', {
              visualize: <b>{t('Visualize')}</b>,
            })}
          </p>
        </li>
        <IfDashboard>
          <li>
            <p>
              {t('4. {share} {shareText} {reuse} by using parameters', {
                share: <b>{t('Share')}</b>,
                shareText: t('the dashboard with your colleagues. Prepare it for'),
                reuse: <b>{t('reuse')}</b>,
              })}
              <UpsellWrapper>
                {' '}
                {t('(contained in {link})', {
                  link: (
                    <a
                      href="https://www.graylog.org/graylog-enterprise-edition"
                      target="_blank"
                      rel="noopener noreferrer">
                      {t('Graylog Enterprise')}
                    </a>
                  ),
                })}
              </UpsellWrapper>
              .
            </p>
          </li>
        </IfDashboard>
      </ul>
      <p>
        {t('You can also have a look at the {link}, to learn more about the widget creation.', {
          link: <DocumentationLink page={DocsHelper.PAGES.DASHBOARDS} text={t('documentation')} />,
        })}
      </p>
    </Jumbotron>
  );
};

const useHasWidgets = () => {
  const widgets = useWidgets();

  return widgets?.size > 0;
};

const Query = () => {
  const hasWidgets = useHasWidgets();

  return hasWidgets ? <WidgetGrid /> : <NoWidgetsInfo />;
};

const memoizedQuery = React.memo(Query);
memoizedQuery.displayName = 'Query';

export default memoizedQuery;
