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

import { Col, Row, Tabs } from 'components/bootstrap';
import { Section } from 'components/common';
import { translate } from 'i18n/translate';

import TemplatesHelper from './TemplatesHelper';
import ConfigurationVariablesHelper from './ConfigurationVariablesHelper';
import ConfigurationHelperStyle from './ConfigurationHelper.css';

type Props = {
  onVariableRename: (...args: any[]) => void;
};

const ConfigurationHelper = ({ onVariableRename }: Props) => (
  <Section title={translate('Collector Configuration Reference')} titleAs="h3">
    <Row className="row-sm">
      <Col md={12}>
        <Tabs defaultValue="runtime-variables">
          <Tabs.List>
            <Tabs.Tab value="runtime-variables">{translate('Runtime Variables')}</Tabs.Tab>
            <Tabs.Tab value="variables">{translate('Variables')}</Tabs.Tab>
            <Tabs.Tab value="reference">{translate('Reference')}</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="runtime-variables">
            <p className={ConfigurationHelperStyle.marginQuickReferenceText}>
              {translate('These variables will be filled with the runtime information from each Sidecar')}
            </p>
            <TemplatesHelper />
          </Tabs.Panel>
          <Tabs.Panel value="variables">
            <p className={ConfigurationHelperStyle.marginQuickReferenceText}>
              {translate('Use variables to share text snippets across multiple configurations.')}
              <br />
              {translate(
                'If your configuration format needs to use literals like {literal}, which shall not act as a variable, you will have to write it as {escaped}.',
                {
                  literal: <code>$&#123;foo&#125;</code>,
                  escaped: <code>$&#123;&apos;$&apos;&#125;&#123;foo&#125;</code>,
                },
              )}
            </p>
            <ConfigurationVariablesHelper onVariableRename={onVariableRename} />
          </Tabs.Panel>
          <Tabs.Panel value="reference">
            <Row className="row-sm">
              <Col md={12}>
                <p className={ConfigurationHelperStyle.marginQuickReferenceText}>
                  {translate('We provide collector configuration templates to get you started.')}
                  <br />
                  {translate('For further information please refer to the official documentation of your collector.')}
                </p>
                <ul className={ConfigurationHelperStyle.ulStyle}>
                  <li>
                    <a
                      href="https://www.elastic.co/guide/en/beats/filebeat/current/index.html"
                      target="_blank"
                      rel="noopener noreferrer">
                      {translate('Filebeat Reference')}
                    </a>{' '}
                  </li>
                  <li>
                    <a
                      href="https://www.elastic.co/guide/en/beats/winlogbeat/current/index.html"
                      target="_blank"
                      rel="noopener noreferrer">
                      {translate('Winlogbeat Reference')}
                    </a>{' '}
                  </li>
                  <li>
                    <a
                      href="https://nxlog.co/docs/nxlog-ce/nxlog-reference-manual.html"
                      target="_blank"
                      rel="noopener noreferrer">
                      {translate('NXLog Reference Manual')}
                    </a>{' '}
                  </li>
                </ul>
              </Col>
            </Row>
          </Tabs.Panel>
        </Tabs>
      </Col>
    </Row>
  </Section>
);

export default ConfigurationHelper;
