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
import React, { useContext, useEffect } from 'react';
import styled from 'styled-components';

import { Alert, Button, Modal } from 'components/bootstrap';
import DocumentationLink from 'components/support/DocumentationLink';
import FormDataContext from 'integrations/contexts/FormDataContext';
import { ApiContext } from 'integrations/aws/context/Api';
import { SidebarContext } from 'integrations/aws/context/Sidebar';
import useFetch from 'integrations/hooks/useFetch';
import FormWrap from 'integrations/aws/common/FormWrap';
import ValidatedSelect from 'integrations/aws/common/ValidatedSelect';
import { ApiRoutes, DocsRoutes } from 'integrations/aws/common/Routes';
import formValidation from 'integrations/aws/utils/formValidation';
import Spinner from 'components/common/Spinner';
import useProductName from 'brand-customization/useProductName';
import { toAWSRequest } from 'integrations/aws/common/formDataAdapter';
import { translate } from 'i18n/translate';

import FormAdvancedOptions from '../FormAdvancedOptions';

const AutoSetupContent = styled.div`
  margin-bottom: 9px;
`;

const LoadingContent = styled(Modal.Body)`
  text-align: center;
`;

const StyledSpinner = styled(Spinner)`
  font-size: 48px;
  color: #702785;
`;

const LoadingMessage = styled.p`
  font-size: 16px;
  font-weight: bold;
  padding-top: 15px;
  color: #a6afbd;
`;

type KinesisStreamsProps = {
  onSubmit: (...args: any[]) => void;
  onChange: (...args: any[]) => void;
  toggleSetup?: (...args: any[]) => void;
};

const KinesisStreams = ({ onChange, onSubmit, toggleSetup = () => {} }: KinesisStreamsProps) => {
  const { formData } = useContext(FormDataContext);
  const { availableStreams, setLogData } = useContext(ApiContext);
  const { clearSidebar, setSidebar } = useContext(SidebarContext);
  const productName = useProductName();
  const [logDataStatus, setLogDataUrl] = useFetch(
    null,
    (response) => {
      setLogData(response);
      onSubmit();
    },
    'POST',
    toAWSRequest(formData, {
      region: formData.awsCloudWatchAwsRegion.value,
      stream_name: formData.awsCloudWatchKinesisStream ? formData.awsCloudWatchKinesisStream.value : '',
    }),
  );

  useEffect(() => {
    setSidebar(
      <Alert bsStyle="info" title={translate('Don’t see the stream you need?')}>
        <AutoSetupContent>
          <p>
            {translate(
              'At least one Kinesis stream must exist in the specified region in order to continue with the setup. The log stream must contain at least a few log messages.',
            )}
          </p>

          <p>
            {translate(
              '{product} also supports the ability to create a Kinesis stream for you and subscribe it to a CloudWatch log group of your choice. Please be aware that this option will create additional resources in your AWS environment that will incur billing charges.',
              { product: productName },
            )}
          </p>
        </AutoSetupContent>

        <Button
          onClick={() => {
            clearSidebar();
            toggleSetup();
          }}
          type="button">
          {translate('Setup Kinesis Automatically')}
        </Button>
      </Alert>,
    );
  }, [clearSidebar, productName, setSidebar, toggleSetup]);

  useEffect(() => {
    if (logDataStatus.error) {
      setLogDataUrl(null);
    }
  }, [logDataStatus.error, setLogDataUrl]);

  const formError = logDataStatus.error
    ? {
        full_message: logDataStatus.error,
        nice_message: (
          <span>
            {translate(
              'We were unable to find any logs in this Kinesis stream. Please select a different Kinesis stream.',
            )}
          </span>
        ),
      }
    : null;

  const handleSubmit = () => {
    setLogDataUrl(ApiRoutes.INTEGRATIONS.AWS.KINESIS.HEALTH_CHECK);
  };

  return (
    <>
      <Modal show={logDataStatus.loading} bsSize="small" onHide={() => {}} closable={false}>
        <LoadingContent>
          <StyledSpinner />
          <LoadingMessage>{translate('This request may take a few moments.')}</LoadingMessage>
        </LoadingContent>
      </Modal>

      <FormWrap
        onSubmit={handleSubmit}
        buttonContent={translate('Verify Stream & Format')}
        loading={logDataStatus.loading}
        error={formError}
        disabled={formValidation.isFormValid(['awsCloudWatchKinesisStream'], formData)}
        title={translate('Select Kinesis Stream')}
        description={
          <>
            <p>{translate('Below is a list of all Kinesis streams found within the specified AWS account.')}</p>
            <p>
              {translate(
                'Please select the stream you would like to read messages from, or follow the {link} documentation for more details on this set up.',
                {
                  link: (
                    <DocumentationLink
                      page={DocsRoutes.INTEGRATIONS.AWS.AWS_KINESIS_CLOUDWATCH_INPUTS}
                      text={translate('AWS Kinesis/CloudWatch Input')}
                    />
                  ),
                },
              )}
            </p>
          </>
        }>
        <ValidatedSelect
          id="awsCloudWatchKinesisStream"
          fieldData={formData.awsCloudWatchKinesisStream}
          onChange={onChange}
          label={translate('Select Stream')}
          options={availableStreams}
          placeholder={translate('Select Kinesis Stream')}
          required
        />

        <FormAdvancedOptions onChange={onChange} />
      </FormWrap>
    </>
  );
};

export default KinesisStreams;
