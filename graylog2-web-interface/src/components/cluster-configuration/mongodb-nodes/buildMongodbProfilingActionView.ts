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
import type {
  MongodbProfilingState,
  MongodbProfilingStatusByLevel,
  MongodbProfilingToggleAction,
} from './useMongodbProfilingToggle';
import { translate } from 'i18n/translate';

type Props = {
  action: MongodbProfilingToggleAction | null;
  state: MongodbProfilingState;
  profilingStatusByLevel: MongodbProfilingStatusByLevel | undefined;
  slowMs: number | undefined;
  isStatusReady: boolean;
  isTogglingProfiling: boolean;
};

export type MongodbProfilingActionView = {
  actionLabel: string;
  actionTitle: string;
  buttonLabel: string;
  enablingProfiling: boolean;
  statusSummary: string;
  enableThresholdLabel: string;
};

// slowMs reflects whatever the MongoDB nodes are already configured with -- Graylog no longer sets it when
// enabling profiling (doing so requires elevated privileges as of MongoDB 8.0.29 / SERVER-130198), so it's
// only known once the status call actually reports it.
const getEnableThresholdLabel = (slowMs: number | undefined): string =>
  slowMs === undefined
    ? translate('level 1')
    : translate('level 1, {slowMs}ms threshold', { slowMs });

const getActionLabel = (action: MongodbProfilingToggleAction | null): string =>
  action === 'disable' ? translate('Disable Profiling') : translate('Enable Profiling');

const getActionLoadingLabel = (action: MongodbProfilingToggleAction | null): string =>
  action === 'disable' ? translate('Disabling...') : translate('Enabling...');

const getActionTitle = (isStatusReady: boolean, enablingProfiling: boolean): string => {
  if (!isStatusReady) {
    return translate('Loading MongoDB profiling status');
  }

  return enablingProfiling
    ? translate('Set profiling to Slow Ops on all MongoDB nodes')
    : translate('Disable profiling on all MongoDB nodes');
};

const getStatusSummary = ({
  isStatusReady,
  state,
  profiledNodesSummary,
  distributionSummary,
  totalNodeCount,
}: {
  isStatusReady: boolean;
  state: MongodbProfilingState;
  profiledNodesSummary: string;
  distributionSummary: string;
  totalNodeCount: number;
}) => {
  if (!isStatusReady) {
    return translate('Loading current profiling status across MongoDB nodes...');
  }

  switch (state) {
    case 'off':
      return translate(
        'Profiling is off for all MongoDB nodes ({summary}). Enable it to collect slow-query diagnostics.',
        { summary: profiledNodesSummary },
      );
    case 'mixed':
      return translate(
        'Profiling differs across MongoDB nodes ({summary}). Enable profiling to make diagnostics consistent.',
        { summary: distributionSummary },
      );
    case 'enabled':
      return translate(
        'Profiling is on for all MongoDB nodes ({summary}). Disable it after troubleshooting to reduce MongoDB overhead.',
        { summary: profiledNodesSummary },
      );
    default:
      if (totalNodeCount > 0) {
        return translate(
          'Profiling state is unavailable ({summary}). You can still update it if needed.',
          { summary: distributionSummary },
        );
      }

      return 'Profiling state is unavailable. You can still update it if needed.';
  }
};

const buildMongodbProfilingActionView = ({
  action,
  state,
  profilingStatusByLevel,
  slowMs,
  isStatusReady,
  isTogglingProfiling,
}: Props): MongodbProfilingActionView => {
  const actionLabel = getActionLabel(action);
  const actionLoadingLabel = getActionLoadingLabel(action);
  const enablingProfiling = action === 'enable';
  const offCount = profilingStatusByLevel?.OFF ?? 0;
  const slowOpsCount = profilingStatusByLevel?.SLOW_OPS ?? 0;
  const allCount = profilingStatusByLevel?.ALL ?? 0;
  const enabledCount = slowOpsCount + allCount;
  const totalNodeCount = offCount + slowOpsCount + allCount;
  const profiledNodesSummary = `${enabledCount}/${totalNodeCount} nodes profiled`;
  const distributionSummary = `OFF ${offCount}, SLOW_OPS ${slowOpsCount}, ALL ${allCount}`;

  const statusSummary = getStatusSummary({
    isStatusReady,
    state,
    profiledNodesSummary,
    distributionSummary,
    totalNodeCount,
  });

  let buttonLabel = 'Loading status...';
  if (isStatusReady) {
    buttonLabel = isTogglingProfiling ? actionLoadingLabel : actionLabel;
  }

  const actionTitle = getActionTitle(isStatusReady, enablingProfiling);
  const enableThresholdLabel = getEnableThresholdLabel(slowMs);

  return {
    actionLabel,
    actionTitle,
    buttonLabel,
    enablingProfiling,
    statusSummary,
    enableThresholdLabel,
  };
};

export default buildMongodbProfilingActionView;
