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
import capitalize from 'lodash/capitalize';
import uniq from 'lodash/uniq';

import { Alert, Button, BootstrapModalConfirm } from 'components/bootstrap';
import { SelectPopover } from 'components/common';
import useSendTelemetry from 'logic/telemetry/useSendTelemetry';
import { TELEMETRY_EVENT_TYPE } from 'logic/telemetry/Constants';
import useTranslation from 'i18n/useTranslation';

import type { SidecarCollectorPairType } from '../types';

const PROCESS_ACTIONS = ['start', 'restart', 'stop'];

const ACTION_LABELS: Record<string, string> = {
  start: 'Start',
  restart: 'Restart',
  stop: 'Stop',
};

const ACTION_GERUNDS: Record<string, string> = {
  start: 'Starting',
  restart: 'Restarting',
  stop: 'Stopping',
};

const ACTION_SUMMARY_MESSAGES: Record<string, string> = {
  start: 'You are going to start log collectors in {count, plural, one{this sidecar} other{these sidecars}}:',
  restart: 'You are going to restart log collectors in {count, plural, one{this sidecar} other{these sidecars}}:',
  stop: 'You are going to stop log collectors in {count, plural, one{this sidecar} other{these sidecars}}:',
};

type Props = {
  selectedSidecarCollectorPairs: SidecarCollectorPairType[];
  onProcessAction: (action: string, pairs: SidecarCollectorPairType[], callback: () => void) => void;
};

const CollectorProcessControl = ({ selectedSidecarCollectorPairs, onProcessAction }: Props) => {
  const { t } = useTranslation();
  const [selectedAction, setSelectedAction] = useState<string>('');
  const [isConfigurationWarningHidden, setIsConfigurationWarningHidden] = useState(false);
  const [showModal, setShowModal] = useState<boolean>(false);
  const sendTelemetry = useSendTelemetry('administration');

  const resetSelectedAction = () => {
    setSelectedAction(undefined);
  };

  const handleProcessActionSelect = (processAction: string[], hideCallback: () => void) => {
    hideCallback();
    setSelectedAction(processAction ? processAction[0] : undefined);
    setShowModal(true);
  };

  const cancelProcessAction = () => {
    resetSelectedAction();
    setShowModal(false);
  };

  const confirmProcessAction = () => {
    sendTelemetry(TELEMETRY_EVENT_TYPE.SIDECARS.PROCESS_ACTION_SET, {
      app_pathname: 'sidecars',
      event_details: {
        action: selectedAction,
      },
    });

    onProcessAction(selectedAction, selectedSidecarCollectorPairs, cancelProcessAction);
  };

  const hideConfigurationWarning = () => {
    setIsConfigurationWarningHidden(true);
  };

  const renderSummaryContent = (selectedSidecars: string[]) => (
    <>
      <p>
        {t(ACTION_SUMMARY_MESSAGES[selectedAction] ?? ACTION_SUMMARY_MESSAGES.start, {
          count: selectedSidecars.length,
        })}
      </p>
      <p>{selectedSidecars.join(', ')}</p>
      <p>{t('Are you sure you want to proceed with this action?')}</p>
    </>
  );

  const renderConfigurationWarning = () => (
    <Alert bsStyle="info" title={t('Collectors without Configuration')}>
      <p>
        {t(
          'At least one selected Collector is not configured yet. To start a new Collector, assign a Configuration to it and the Sidecar will start the process for you.',
        )}
      </p>
      <p>
        {t('{action} a Collector without Configuration will have no effect.', {
          action: t(ACTION_GERUNDS[selectedAction] ?? ACTION_GERUNDS.start),
        })}
      </p>
      <Button bsSize="xsmall" bsStyle="primary" onClick={hideConfigurationWarning}>
        {t('Understood, continue anyway')}
      </Button>
    </Alert>
  );

  const renderProcessActionSummary = () => {
    const selectedSidecars = uniq<string>(selectedSidecarCollectorPairs.map(({ sidecar }) => sidecar.node_name));

    // Check if all selected collectors have assigned configurations
    const allHaveConfigurationsAssigned = selectedSidecarCollectorPairs.every(({ collector, sidecar }) =>
      sidecar.assignments.some(({ collector_id }) => collector_id === collector.id),
    );

    const shouldShowConfigurationWarning = !isConfigurationWarningHidden && !allHaveConfigurationsAssigned;

    return (
      <BootstrapModalConfirm
        showModal={showModal}
        title={t('Process action summary')}
        confirmButtonDisabled={shouldShowConfigurationWarning}
        onConfirm={confirmProcessAction}
        onCancel={cancelProcessAction}>
        <div>
          {shouldShowConfigurationWarning ? renderConfigurationWarning() : renderSummaryContent(selectedSidecars)}
        </div>
      </BootstrapModalConfirm>
    );
  };

  const actionFormatter = (action: string) => t(ACTION_LABELS[action] ?? capitalize(action));

  return (
    <span>
      <SelectPopover
        title={t('Manage collector processes')}
        triggerNode={
          <Button bsStyle="primary" bsSize="small">
            {t('Process')}
          </Button>
        }
        items={PROCESS_ACTIONS}
        itemFormatter={actionFormatter}
        selectedItems={selectedAction ? [selectedAction] : []}
        displayDataFilter={false}
        onItemSelect={handleProcessActionSelect}
      />
      {renderProcessActionSummary()}
    </span>
  );
};

export default CollectorProcessControl;
