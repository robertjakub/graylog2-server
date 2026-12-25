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
/* eslint-disable global-require, @typescript-eslint/no-require-imports */
type RawStringFinding = {
  rule: string;
  file: string;
  line: number;
  snippet: string;
};
type AdjudicationResult = {
  unadjudicated: Array<RawStringFinding>;
  stale: Array<string>;
};

const { findRawStrings, adjudicate } = require('../../dev/i18n/rawStrings') as {
  findRawStrings: () => Array<RawStringFinding>;
  adjudicate: (findings: Array<RawStringFinding>) => AdjudicationResult;
};
/* eslint-enable global-require, @typescript-eslint/no-require-imports */

// Gate for the raw-string detector (dev/i18n/rawStrings.js) — the prop-level
// leak shape that produced every R2/R3 finding of 2026-12-25. R2 and R3 are
// empty and the 7 remaining R1 findings are adjudicated non-prose (whitespace
// spacers, JSON/OS labels) in the detector's ADJUDICATED list. This test fails
// on any NEW finding and on any stale adjudication, so neither new leaks nor
// a rotted allowlist — nor a silently broken detector — pass CI.
describe('raw-string detector gate', () => {
  let result: AdjudicationResult;

  beforeAll(() => {
    result = adjudicate(findRawStrings());
  });

  it('has no unadjudicated findings', () => {
    // translate the leak, or adjudicate it in dev/i18n/rawStrings.js with a reason
    const formatted = result.unadjudicated.map((f) => `${f.file}:${f.line} [${f.rule}] ${f.snippet}`);
    expect(formatted).toEqual([]);
  });

  it('has no stale adjudications', () => {
    // stale = an ADJUDICATED entry that matched no finding: the code changed
    // (remove the entry) or the detector broke (fix it) — both must fail.
    // This doubles as the "scan is not silently empty" canary.
    expect(result.stale).toEqual([]);
  });
});
