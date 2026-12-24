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

import type { StreamRulesInputs } from '@graylog/server-api';

import type { StreamRule } from 'logic/streams/types';
import STREAM_RULE_TYPES from 'logic/streams/streamRuleTypes';
import useStreamRuleTypes from 'components/streams/hooks/useStreamRuleTypes';
import type { StubResponse } from 'util/UtilityTypes';
import useTranslation from 'i18n/useTranslation';
import { translate } from 'i18n/translate';

type StreamRuleInputs = StubResponse<typeof StreamRulesInputs.list>['inputs'];

// NOT a catalog message: `<empty>` is ICU *tag* syntax, so react-intl would parse
// the angle brackets as a rich-text placeholder instead of literal text.
const EMPTY_TAG = '<empty>';

const formatRuleValue = (inputs: StreamRuleInputs | undefined, streamRule: Partial<StreamRule>) => {
  if (streamRule.type === STREAM_RULE_TYPES.MATCH_INPUT) {
    const input = inputs?.find(({ id }) => id === streamRule.value);

    if (input) {
      return `${input.title} (${input.name}: ${input.id})`;
    }

    // same ICU-tag hazard as EMPTY_TAG, so this stays a plain string too
    return `<deleted input>: ${streamRule.value}`;
  }

  if (streamRule.type !== STREAM_RULE_TYPES.FIELD_PRESENCE) {
    if (streamRule.value) {
      return streamRule.value;
    }

    return EMPTY_TAG;
  }

  return null;
};

const formatRuleField = (streamRule: Partial<StreamRule>) => {
  if (streamRule.field) {
    return streamRule.field;
  }

  if (streamRule.type === STREAM_RULE_TYPES.MATCH_INPUT) {
    return 'gl_source_input';
  }

  return EMPTY_TAG;
};

type Props = {
  streamRule: Partial<StreamRule>;
  inputs: StreamRuleInputs | undefined;
};

const HumanReadableStreamRule = ({ streamRule, inputs }: Props) => {
  const { t } = useTranslation();
  const { data: streamRuleTypes } = useStreamRuleTypes();
  const streamRuleType = streamRuleTypes?.find(({ id }) => id === streamRule.type);
  // Negation is part of the message, not a suffix: Polish puts "nie" before the
  // verb, English after it, so a concatenated "must not" cannot be translated.
  const verb = streamRule.inverted ? t('must not') : t('must');
  const longDesc = streamRuleType ? translate(streamRuleType.long_desc) : '';

  if (streamRule.type === STREAM_RULE_TYPES.ALWAYS_MATCHES) {
    return <span>{t('Rule always matches')}</span>;
  }

  return (
    <span>
      <em>{formatRuleField(streamRule)}</em> <strong>{verb}</strong> {longDesc}{' '}
      <em>{formatRuleValue(inputs, streamRule)}</em>
    </span>
  );
};

export default HumanReadableStreamRule;
