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
type GapEntry = {
  constant: string;
  usedAt: Array<{ file: string; line: number }>;
  declaredAt: { file: string; line: number };
  missing: Array<string>;
};
type GateResult = {
  gaps: Array<GapEntry>;
  unresolved: Array<{ constant: string; usedAt: Array<{ file: string; line: number }> }>;
  dynamic: Array<{ constant: string }>;
  callSiteCount: number;
};

const { findConstantIdGaps } = require('../../dev/i18n/variableIds') as { findConstantIdGaps: () => GateResult };
/* eslint-enable global-require, @typescript-eslint/no-require-imports */

// Gate for the translate(variable) blind spot (STATUS.md, "Known tooling
// limits"): message ids that reach the screen through a constant map — the
// shape that let the Unsaved View breadcrumb render English while tsc, jest
// and the render check all stayed green. The detector lives in
// dev/i18n/variableIds.js; this test makes a regression fail CI instead of a
// human reading a report.
describe('translate(variable) catalog gate', () => {
  let result: GateResult;

  beforeAll(() => {
    result = findConstantIdGaps();
  });

  it('finds translate(variable) call sites at all (the scan is not silently empty)', () => {
    expect(result.callSiteCount).toBeGreaterThan(0);
  });

  it('resolves every constant-derived message id in the en-US catalog', () => {
    // the failure message carries the full gap list (constant, location, ids)
    expect(result.gaps).toEqual([]);
  });

  it('has no unresolved constant declarations', () => {
    // unresolved means the detector could not find the declaration in src —
    // a blind spot rather than a proven bug; keep it at zero so new shapes
    // (constants from plugins or node modules) are noticed and triaged
    expect(result.unresolved.map((entry) => entry.constant)).toEqual([]);
  });
});
