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
import styled, { css } from 'styled-components';
import capitalize from 'lodash/capitalize';

import { LinkToNode, RelativeTime, Section, Link } from 'components/common';
import { Alert, ListGroup, ListGroupItem } from 'components/bootstrap';
import type {
  StreamMessageCount,
  InputNodeStateInfo,
  InputNodeStates,
  InputDiagnosisMetrics,
} from 'components/inputs/InputDiagnosis/useInputDiagnosis';
import ShowReceivedMessagesButton from 'components/inputs/InputDiagnosis/ShowReceivedMessagesButton';
import NetworkStats from 'components/inputs/InputDiagnosis/NetworkStats';
import Routes from 'routing/Routes';
import type { Input } from 'components/messageloaders/Types';
import SectionGrid from 'components/common/Section/SectionGrid';
import StatusColorIndicator from 'components/common/StatusColorIndicator';
import DiagnosisMessageErrors from 'components/inputs/InputDiagnosis/DiagnosisMessageErrors';
import { DIAGNOSIS_HELP } from 'components/inputs/InputDiagnosis/Constants';
import HelpPopoverButton from 'components/common/HelpPopoverButton';
import { translate } from 'i18n/translate';

export const StyledListGroupItem = styled(ListGroupItem)(
  ({ theme }) => css`
    display: flex;
    padding-inline: ${theme.spacings.sm};
  `,
);

const StyledP = styled.p(
  ({ theme }) => css`
    &&.description {
      color: ${theme.colors.gray[50]};
    }
  `,
);

export const StyledSectionGrid = styled(SectionGrid)<{ $rows?: string }>(
  ({ $rows, theme }) => css`
    grid-template-rows: ${$rows || '1fr'};
    gap: ${theme.spacings.xs};
  `,
);

const InputMessage = styled.p(
  ({ theme }) => css`
    max-width: 69%;
    margin-bottom: 0;
    white-space: break-spaces;
    display: flex;

    @media (max-width: ${theme.breakpoints.max.md}) {
      max-width: 59%;
    }
  `,
);

export const StyledListGroup = styled(ListGroup)(
  ({ theme }) => css`
    border: 1px solid ${theme.colors.table.row.divider};
    background-color: ${theme.colors.global.contentBackground};
    border-radius: ${theme.spacings.xs};
  `,
);

export const StyledTitle = styled.p(
  ({ theme }) => css`
    font-weight: bold;
    margin-bottom: 0;
    margin-right: 1%;
    width: 30%;

    @media (max-width: ${theme.breakpoints.max.md}) {
      width: 40%;
    }
  `,
);

const StyledTitleLink = styled(Link)(
  ({ theme }) => css`
    font-weight: bold;
    margin-right: 3%;
    width: 30%;

    @media (max-width: ${theme.breakpoints.max.md}) {
      width: 40%;
    }
  `,
);

const StyledSpan = styled.span`
  padding-left: ${({ theme }) => theme.spacings.xs};
`;

export const NodeListItemContent = styled.div(
  ({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacings.xs};
    width: 100%;
  `,
);

export const NodeDetailsRow = styled.div`
  display: flex;
  align-items: flex-start;
`;

export const TroubleshootingContainer = styled.div`
  max-height: 400px;
  overflow-y: scroll;
`;

export const StyledList = styled.ul(
  ({ theme }) => css`
    list-style-type: disc;
    padding-left: 20px;

    li {
      margin-bottom: ${theme.spacings.xs};
    }

    ul {
      margin-top: ${theme.spacings.xs};
    }
  `,
);

const NodeListItem = ({
  detailedMessage,
  lastFailedAt = undefined,
  nodeId,
}: {
  detailedMessage: InputNodeStateInfo['detailed_message'];
  lastFailedAt?: InputNodeStateInfo['last_failed_at'];
  nodeId: InputNodeStateInfo['node_id'];
}) => {
  if (!detailedMessage && !nodeId && !lastFailedAt) return null;

  return (
    <StyledListGroupItem key={detailedMessage}>
      <NodeListItemContent>
        {nodeId && (
          <NodeDetailsRow>
            <StyledTitle>{translate('Node ID:')}</StyledTitle>
            <Link to={Routes.SYSTEM.CLUSTER.NODE_SHOW(nodeId)}>{nodeId}</Link>
          </NodeDetailsRow>
        )}
        {detailedMessage && (
          <NodeDetailsRow>
            <StyledTitle>{translate('Message:')}</StyledTitle>
            <InputMessage>{detailedMessage}</InputMessage>
          </NodeDetailsRow>
        )}
        {lastFailedAt && (
          <NodeDetailsRow>
            <StyledTitle>{translate('Last failed:')}</StyledTitle>
            <RelativeTime dateTime={lastFailedAt} />
          </NodeDetailsRow>
        )}
      </NodeListItemContent>
    </StyledListGroupItem>
  );
};

const StateListItem = ({
  state,
  nodeStates,
  total,
}: {
  state: string;
  nodeStates: Array<InputNodeStateInfo>;
  total: number;
}) => {
  const showNodesList = nodeStates.some((stateInfo) => stateInfo.detailed_message || stateInfo.node_id);

  if (showNodesList) {
    return (
      <>
        <StyledListGroupItem>
          <StyledTitle>{capitalize(state)}:</StyledTitle>
          {nodeStates.length}/{total} nodes
        </StyledListGroupItem>
        {nodeStates.map(({ detailed_message, last_failed_at, node_id }) => (
          <NodeListItem
            key={node_id}
            detailedMessage={detailed_message}
            lastFailedAt={last_failed_at}
            nodeId={node_id}
          />
        ))}
      </>
    );
  }

  return (
    <StyledListGroupItem>
      <StyledTitle>{state}:</StyledTitle>
      {nodeStates.length}/{total}
    </StyledListGroupItem>
  );
};

type Props = {
  input: Input;
  inputId: string;
  inputNodeStates: InputNodeStates;
  inputMetrics: InputDiagnosisMetrics;
  productName: string;
  listeningProtocol: string | undefined;
  isInputStateDown: boolean;
  hasReceivedMessageMetrics: boolean;
  hasReceivedMessage: boolean;
};

const InputDiagnosisOverviewTab = ({
  input,
  inputId,
  inputNodeStates,
  inputMetrics,
  productName,
  listeningProtocol,
  isInputStateDown,
  hasReceivedMessageMetrics,
  hasReceivedMessage,
}: Props) => (
  <StyledSectionGrid $columns="1fr 1fr" $rows="1fr 1fr">
    <StyledSectionGrid $columns="1fr" $rows="1fr 1fr">
      <Section
        title={translate('Information')}
        preHeaderSection={<StatusColorIndicator radius="50%" />}
        headerLeftSection={
          <HelpPopoverButton
            helpText={translate(
              'This Input Is Listening On:\n{listeningOn}\n\nThis Input is Listening For:\n{listeningFor}',
              {
                listeningOn: DIAGNOSIS_HELP.INPUT_LISTENING_ON(productName),
                listeningFor: DIAGNOSIS_HELP.INPUT_LISTENING_FOR(),
              },
            )}
          />
        }>
        <StyledP>{translate('The address on which the Input is being run.')}</StyledP>
        <StyledListGroup>
          <StyledListGroupItem>
            <StyledTitle>{translate('Input Title:')}</StyledTitle>
            {input.title}
          </StyledListGroupItem>
          <StyledListGroupItem>
            <StyledTitle>{translate('Input Type:')}</StyledTitle>
            {input.name}
          </StyledListGroupItem>
          <StyledListGroupItem>
            <StyledTitle>{translate('This Input is running on:')}</StyledTitle>
            {input.global ? `all ${productName} nodes` : <LinkToNode nodeId={input.node} />}
          </StyledListGroupItem>
          {input.attributes?.bind_address && input.attributes?.port && (
            <>
              <StyledListGroupItem>
                <StyledTitle>{translate('This Input is listening on:')}</StyledTitle>
                {translate('Bind address {address}, Port {port}.', {
                  address: input.attributes?.bind_address ?? '',
                  port: input.attributes?.port ?? '',
                })}
              </StyledListGroupItem>
              {listeningProtocol && (
                <StyledListGroupItem>
                  <StyledTitle>{translate('This Input is listening for:')}</StyledTitle>
                  {listeningProtocol}
                </StyledListGroupItem>
              )}
            </>
          )}
        </StyledListGroup>
      </Section>
      <Section
        title={translate('State')}
        preHeaderSection={
          <StatusColorIndicator
            radius="50%"
            data-testid="state-indicator"
            bsStyle={isInputStateDown ? 'danger' : 'success'}
          />
        }
        headerLeftSection={<HelpPopoverButton helpText={DIAGNOSIS_HELP.INPUT_STATE()} />}>
        <StyledP>
          {translate(
            'Number of {product} nodes the Input is configured to run, and on how many it is running. If any are not running, click to see any associated error messages.',
            { product: productName },
          )}
        </StyledP>
        <StyledListGroup>
          {inputMetrics.failedStarts15mCount !== undefined && (
            <StyledListGroupItem>
              <StyledTitle>{translate('Failed starts (last 15min):')}</StyledTitle>
              {inputMetrics.failedStarts15mCount}
            </StyledListGroupItem>
          )}
          {Object.entries(inputNodeStates.states).map(([state, nodeStates]) => (
            <StateListItem key={state} state={state} nodeStates={nodeStates} total={inputNodeStates.total} />
          ))}
          {Object.keys(inputNodeStates.states).length === 0 && (
            <StyledListGroupItem>{translate('Input is not running.')}</StyledListGroupItem>
          )}
        </StyledListGroup>
      </Section>
    </StyledSectionGrid>
    <Section title={translate('Troubleshooting')}>
      <TroubleshootingContainer>
        <Alert>
          <p>
            <strong>{translate('If Input is in a failed state.')}</strong>
          </p>
          <StyledList>
            <li>
              {translate(
                'When an Input fails on one or more {product} nodes, the Message field of the State panel will show a short error message; a full length error message may be found in the {product} server.log file.',
                { product: productName },
              )}
            </li>
            <li>
              {translate(
                'An input configured to use a specified port will fail if that port is privileged (and {product} is not running as root), or already in use by another Input or application.',
                { product: productName },
              )}
            </li>
            <li>{translate('An input will fail if it is unable to route to the specified IP.')}</li>
            <li>
              {translate(
                'An input that requires an internet connection in order to connect to an API will fail if it has no internet connection or else is unable to route to that API.',
              )}
            </li>
            <li>{translate('A TCP input will fail if it has an invalid or expired certificate.')}</li>
            <li>
              {translate(
                'Inputs that connect to an external API (for example, the Microsoft Azure Input) require configuration changes at the source to enable {product} to collect logs. The steps required will be detailed on the appropriate documentation sub-page for that Input. An input that connects to an external API will fail if incorrectly configured at either the {product} side, or (as applicable) the side hosting the API.',
                { product: productName },
              )}
            </li>
          </StyledList>
          <br />
          <p>
            <strong>{translate('If Input is running on all nodes, but messages are not reaching the Input.')}</strong>
          </p>
          <StyledList>
            <li>
              {translate(
                'Check the Network I/O field of the Received Traffic panel. If no traffic is showing here, that suggests a connectivity problem.',
              )}
              <StyledList>
                <li>
                  {translate(
                    'If no traffic is showing, first troubleshoot network connectivity between the {product} server(s) and the log source. This may be achieved by running ping, telnet or tracert commands.',
                    { product: productName },
                  )}
                </li>
                <li>
                  {translate(
                    'For Inputs that connect to an external API, check the {product} server.log file - authentication failures (invalid logins or permissions to perform the action on the API) will be printed in full here.',
                    { product: productName },
                  )}
                </li>
              </StyledList>
            </li>

            <li>
              {translate(
                'If traffic is showing on the Network I/O field of the Received Traffic panel, but no messages have been received, this suggests the messages are not being sent in a format appropriate to the Input.',
              )}
              <StyledList>
                <li>{translate('TCP input cannot read UDP traffic, and vice versa.')}</li>
                <li>
                  {translate(
                    'A message with no content will be discarded. This can be monitored via the Empty Messages Discarded field.',
                  )}
                </li>
                <li>
                  {translate(
                    'Listener Inputs expect messages in a limited range of formats and may be unable to read messages in foreign formats. For troubleshooting purposes, the Raw Text Input has the most permissive requirements.',
                  )}
                </li>
              </StyledList>
            </li>
          </StyledList>
          <br />
          <p>
            <strong>
              {translate(
                'If Input is running on all nodes, messages are reaching the Input, but some (or all) are showing as Message Errors.',
              )}
            </strong>
          </p>
          <StyledList>
            <li>
              {translate(
                'On Licensed Enterprise clusters, Failure Processing can be enabled to allow storage of messages that error at each stage - input, processing, and writing to the search cluster, along with details of the failure - see the failure_cause and failure_details fields. Navigate to the Message Error panel and click on the message count to examine individual failed messages.',
              )}
            </li>
          </StyledList>
        </Alert>
      </TroubleshootingContainer>
    </Section>
    <StyledSectionGrid $columns="1fr" $rows="1fr 1fr">
      <Section
        preHeaderSection={
          <StatusColorIndicator radius="50%" bsStyle={hasReceivedMessageMetrics ? 'success' : 'gray'} />
        }
        headerLeftSection={
          <HelpPopoverButton
            helpText={translate('Empty Messages discarded:\n{discarded}\n\nNetwork I/O:\n{networkIO}', {
              discarded: DIAGNOSIS_HELP.EMPTY_MESSAGES_DISCARDED(),
              networkIO: DIAGNOSIS_HELP.NETWORK_IO(),
            })}
          />
        }
        title={translate('Received Traffic')}>
        <StyledP>
          {translate(
            'Messages and network traffic that has reached the input. Note: metrics show the last 15 minutes only.',
          )}
        </StyledP>
        {inputMetrics && (
          <StyledListGroup>
            <StyledListGroupItem>
              <StyledTitle>{translate('Total Messages received by Input:')}</StyledTitle>
              {inputMetrics.incomingMessagesTotal} events
            </StyledListGroupItem>
            <StyledListGroupItem>
              <StyledTitle>{translate('Empty Messages discarded:')}</StyledTitle>
              {inputMetrics.emptyMessages}
            </StyledListGroupItem>
            {Number.isInteger(inputMetrics.open_connections) && Number.isInteger(inputMetrics.total_connections) && (
              <StyledListGroupItem>
                <StyledTitle>{translate('Active Connections:')}</StyledTitle>
                {inputMetrics.open_connections}&nbsp; ({inputMetrics.total_connections} total)
              </StyledListGroupItem>
            )}
            {Number.isInteger(inputMetrics.read_bytes_1sec) && Number.isInteger(inputMetrics.read_bytes_total) && (
              <StyledListGroupItem>
                <StyledTitle>{translate('Network I/O:')}</StyledTitle>
                <NetworkStats
                  readBytes1Sec={inputMetrics.read_bytes_1sec}
                  readBytesTotal={inputMetrics.read_bytes_total}
                  writtenBytes1Sec={inputMetrics.write_bytes_1sec}
                  writtenBytesTotal={inputMetrics.write_bytes_total}
                />
              </StyledListGroupItem>
            )}
          </StyledListGroup>
        )}
      </Section>
      <DiagnosisMessageErrors messageErrors={inputMetrics.message_errors} inputId={inputId} />
    </StyledSectionGrid>
    <Section
      preHeaderSection={<StatusColorIndicator radius="50%" bsStyle={hasReceivedMessage ? 'success' : 'gray'} />}
      title={translate('Received Message count by Stream')}
      headerLeftSection={<HelpPopoverButton helpText={DIAGNOSIS_HELP.RECEIVED_MESSAGE_COUNT_BY_STREAM()} />}
      actions={<ShowReceivedMessagesButton input={input} />}>
      <StyledP>
        {translate(
          'Messages successfully ingested from this Input in the last 15 minutes. Click on the Stream to inspect the messages.',
        )}
      </StyledP>
      {inputMetrics.stream_message_count?.length ? (
        <StyledListGroup>
          {inputMetrics.stream_message_count.map((stream: StreamMessageCount) => (
            <StyledListGroupItem key={stream.stream_id}>
              <StyledTitleLink
                to={Routes.search_with_query(`gl2_source_input:${input.id}`, 'relative', { relative: 900 }, [
                  stream.stream_id,
                ])}>
                <strong>{stream.stream_name}:</strong>
              </StyledTitleLink>
              <StyledSpan>{stream.count}</StyledSpan>
            </StyledListGroupItem>
          ))}
        </StyledListGroup>
      ) : (
        <StyledP>
          <em>{translate('No messages from this Input were routed into Streams in the last 15 minutes.')}</em>
        </StyledP>
      )}
    </Section>
  </StyledSectionGrid>
);

export default InputDiagnosisOverviewTab;
