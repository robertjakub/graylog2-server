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

import StreamRuleList from 'components/streamrules/StreamRuleList';
import type { Stream } from 'logic/streams/types';
import { translate } from 'i18n/translate';

type Props = {
  stream: Stream;
};

const matchingTypeSentence = (stream: Stream) =>
  stream.matching_type === 'OR'
    ? translate(
        'Must match at least one of the {count, plural, one{# configured stream rule} other{# configured stream rules}}.',
        { count: stream.rules.length },
      )
    : translate(
        'Must match all of the {count, plural, one{# configured stream rule} other{# configured stream rules}}.',
        { count: stream.rules.length },
      );

const ExpandedRulesSection = ({ stream }: Props) => (
  <>
    <p>{matchingTypeSentence(stream)}</p>
    <StreamRuleList stream={stream} />
  </>
);

export default ExpandedRulesSection;
