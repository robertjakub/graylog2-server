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
import { useContext } from 'react';
import styled from 'styled-components';

import useTranslation from 'i18n/useTranslation';
import LanguageContext from 'i18n/LanguageContext';
import { LOCALE_DISPLAY_NAMES } from 'i18n/locales';
import { INPUT_BORDER_RADIUS } from 'theme/constants';

const LanguageSelectWrap = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: inherit;
`;

const StyledLanguageSelect = styled.select`
  background: transparent;
  color: inherit;
  border: 1px solid ${(props) => props.theme.colors.variant.dark.default};
  border-radius: ${INPUT_BORDER_RADIUS};
  padding: 2px 4px;
  font-family: inherit;
  font-size: inherit;
`;

type Props = {
  /** Shows a visible "Language" label next to the select. */
  showLabel?: boolean;
  className?: string;
};

/**
 * Lets the user choose the UI language. The languages are always displayed in their
 * own language, which is the common convention for language pickers.
 *
 * The choice is applied immediately and persisted (see `AppIntlProvider`).
 */
const LanguageSelect = ({ showLabel = false, className = undefined }: Props) => {
  const { t } = useTranslation();
  const { locale, setLocale, supportedLocales } = useContext(LanguageContext);

  return (
    <LanguageSelectWrap className={className}>
      {showLabel && <span>{t('Language')}</span>}
      <StyledLanguageSelect
        value={locale}
        onChange={(event) => setLocale(event.target.value)}
        aria-label={showLabel ? undefined : t('Language')}
        data-testid="language-select">
        {supportedLocales.map((supportedLocale) => (
          <option key={supportedLocale} value={supportedLocale}>
            {LOCALE_DISPLAY_NAMES[supportedLocale]}
          </option>
        ))}
      </StyledLanguageSelect>
    </LanguageSelectWrap>
  );
};

export default LanguageSelect;
