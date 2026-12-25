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

import useRightSidebar from 'hooks/useRightSidebar';
import usePluginEntities from 'hooks/usePluginEntities';
import IconButton from 'components/common/IconButton';
import { translate } from 'i18n/translate';
import useTranslation from 'i18n/useTranslation';

import { COLLAPSED_SIDEBAR_ORDER, STACKED_MIN_HEIGHT_BELOW, SidebarContentArea, SidebarPanel } from './SidebarStyles';
import CollapsedSidebar from './CollapsedSidebar';
import SidebarPanelHeader from './SidebarPanelHeader';
import useRightSidebarWidth from './useRightSidebarWidth';
import SidebarWidthHandle from './SidebarWidthHandle';

// Stacked above a global sidebar like the Assistant, it is as wide as the column, without widening it.
const Container = styled(SidebarPanel)<{ $stackedHeight: number | undefined; $slidesIn: boolean }>(
  ({ $stackedHeight, $slidesIn }) => css`
    position: sticky;
    top: 0;
    ${
      !$slidesIn &&
      css`
        animation: none;
      `
    }

    ${
      $stackedHeight !== undefined &&
      css`
        width: auto;
        min-width: 0;
        flex-shrink: 0;
        contain: inline-size;
        height: ${$stackedHeight}px;
        max-height: calc(100% - ${STACKED_MIN_HEIGHT_BELOW}px);
      `
    }
  `,
);

type PanelProps = React.PropsWithChildren<{
  width: number;
  slidesIn: boolean;
  stackedHeight: number | undefined;
  title: string;
}>;

// Decides when it shows whether it slides in: only next to the page, as the column's width cannot be animated, and not
// when a page opened it while loading.
// Deciding once keeps switching between stacked and side by side from replaying the slide, which looked like the
// sidebar closing and opening again.
const Panel = ({ width, slidesIn, stackedHeight, title, children = undefined }: PanelProps) => {
  const { t } = useTranslation();
  const [slides] = useState(slidesIn && stackedHeight === undefined);

  return (
    <Container
      $width={width}
      $stackedHeight={stackedHeight}
      $slidesIn={slides}
      role="complementary"
      aria-label={t('{title} sidebar', { title })}>
      {children}
    </Container>
  );
};

const Collapsed = styled(CollapsedSidebar)(
  ({ theme }) => css`
    order: ${COLLAPSED_SIDEBAR_ORDER};
    border-left: 1px solid ${theme.colors.cards.border};
  `,
);

type Props = {
  // Set while it is stacked above a global sidebar like the Assistant, in one column, which has the resize handle.
  stackedHeight?: number;
};

const RightSidebar = ({ stackedHeight = undefined }: Props) => {
  const { t } = useTranslation();
  const {
    content,
    isCollapsed,
    slidesIn,
    closeSidebar,
    collapseSidebar,
    expandSidebar,
    goBack,
    goForward,
    canGoBack,
    canGoForward,
  } = useRightSidebar();
  const sidebarComponents = usePluginEntities('sidebar.components');
  const [width] = useRightSidebarWidth();

  if (!content) {
    return null;
  }

  // Titles arrive as data from callers (pages, plugins); translate them here, the same
  // way the views sidebar translates its section titles at render time.
  const sidebarTitle = translate(content.title);

  if (isCollapsed) {
    return (
      <Collapsed
        role="complementary"
        aria-label={t('{title} sidebar (collapsed)', { title: sidebarTitle })}
        expandTitle={t('Expand sidebar')}
        closeTitle={t('Close sidebar')}
        onExpand={expandSidebar}
        onClose={closeSidebar}>
        {sidebarTitle}
      </Collapsed>
    );
  }

  const ContentComponent =
    content.component ?? sidebarComponents.find((c) => c.key === content.componentKey)?.component;

  if (!ContentComponent) {
    return null;
  }

  return (
    <Panel width={width} slidesIn={slidesIn} stackedHeight={stackedHeight} title={sidebarTitle}>
      {stackedHeight === undefined && <SidebarWidthHandle label={t('Resize sidebar')} />}
      <SidebarPanelHeader
        titleId="sidebar-title"
        title={sidebarTitle}
        leading={
          <>
            <IconButton
              name="arrow_back"
              title={t('Go back')}
              onClick={goBack}
              disabled={!canGoBack}
              aria-label={t('Go back to previous content')}
            />
            <IconButton
              name="arrow_forward"
              title={t('Go forward')}
              onClick={goForward}
              disabled={!canGoForward}
              aria-label={t('Go forward to next content')}
            />
          </>
        }
        onCollapse={collapseSidebar}
        onClose={closeSidebar}
      />
      <SidebarContentArea aria-labelledby="sidebar-title">
        <ContentComponent {...(content.props || {})} />
      </SidebarContentArea>
    </Panel>
  );
};

export default RightSidebar;
