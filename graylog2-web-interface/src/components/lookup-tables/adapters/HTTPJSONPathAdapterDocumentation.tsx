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
/* eslint-disable no-template-curly-in-string */
import React from 'react';

import { Col, Row } from 'components/bootstrap';
import { Accordion, AccordionItem } from 'components/common';
import useTranslation from 'i18n/useTranslation';

const exampleJSON = `{
  "user": {
    "login": "jane",
    "full_name": "Jane Doe",
    "roles": ["admin", "developer"],
    "contact": {
      "email": "jane@example.com",
      "cellphone": "+49123456789"
    }
  }
}`;
const noMultiResult = '{"value": "Jane Doe"}';
const mapResult = `{
  "login": "jane",
  "full_name": "Jane Doe",
  "roles": ["admin", "developer"],
  "contact": {
    "email": "jane@example.com",
    "cellphone": "+49123456789"
  }
}`;
const smallMapResult = `{
  "email": "jane@example.com",
  "cellphone": "+49123456789"
}`;
const listResult = `{
  "value": ["admin", "developer"]
}`;
const pipelineRule = `rule "lookup user"
when has_field("user_login")
then
  // Get the user login from the message
  let userLogin = to_string($message.user_login);
  // Lookup the single value, in our case the full name, in the user-api lookup table
  let userName = lookup_value("user-api", userLogin);
  // Set the field "user_name" in the message
  set_field("user_name", userName)

  // Lookup the multi value in the user-api lookup table
  let userData = lookup("user-api", userLogin);
  // Set the email and cellphone as fields in the message
  set_field("user_email", userData["email"]);
  set_field("user_cellphone", userData["cellphone"]);
end`;

const HTTPJSONPathAdapterDocumentation = () => {
  const { t } = useTranslation();
  const accordionItems = [
    {
      value: 'lookup_url',
      label: 'Lookup URL',
      content: (
        <div>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t(
              'The URL that will be used for the HTTP request. To use the {lookupKey} in the URL, the {key} value can be used. This variable will be replaced by the actual key that is passed to a lookup function.',
              { lookupKey: <em>lookup key</em>, key: <code>{'${key}'}</code> },
            )}
            <br />
            {t('(example: {example})', { example: <code>{'https://example.com/api/lookup?key=${key}'}</code> })}
          </p>
        </div>
      ),
    },
    {
      value: 'single_value',
      label: 'Single value JSONPath',
      content: (
        <div>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t(
              'This JSONPath expression will be used to parse the {value} of the lookup result. (example: {example})',
              {
                value: <em>single value</em>,
                example: <code>$.user.full_name</code>,
              },
            )}
          </p>
        </div>
      ),
    },
    {
      value: 'multi_value',
      label: 'Multi value JSONPath',
      content: (
        <div>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t(
              'This JSONPath expression will be used to parse the {value} of the lookup result. (example: {example}) The multi value JSONPath setting is {optional}. Without it, the single value is also present in the multi value result.',
              { value: <em>multi value</em>, example: <code>$.users[*]</code>, optional: <em>optional</em> },
            )}
          </p>
        </div>
      ),
    },
    {
      value: 'http_useragent',
      label: 'HTTP User-Agent',
      content: (
        <div>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t(
              'This is the {header} header that will be used for the HTTP requests. You should include some contact details so owners of the services you query know whom to contact if issues arise. (like excessive API requests from your cluster)',
              { header: <em>{t('User-Agent')}</em> },
            )}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div>
      <p>
        {t(
          'The HTTPJSONPath data adapter executes {method} requests to lookup a key and parses the result based on configured JSONPath expressions.',
          { method: <em>HTTP GET</em> },
        )}
      </p>

      <p>
        {t(
          'Every lookup table result has two values. A {single} and a {multi}. The single value will be used when the lookup result is expected to be a string, number or boolean. The multi value will be used when the lookup result is expected to be a map or list.',
          { single: <em>single value</em>, multi: <em>multi value</em> },
        )}
      </p>

      <h3 style={{ marginBottom: 10 }}>{t('Configuration')}</h3>

      <Accordion id="http-json-path-adapter-documentation" defaultActiveKey="lookup_url">
        {accordionItems.map(({ value, label, content }) => (
          <AccordionItem key={value} id={value} name={t(label)}>
            {content}
          </AccordionItem>
        ))}
      </Accordion>

      <hr />

      <h3 style={{ marginBottom: 10 }}>{t('Example')}</h3>
      <p>
        {t('This shows an example configuration and the values that will be returned from a lookup.')}
        <br />
        {t('The configured URL is {url} and the {key} gets replaced by {replacement} during the lookup request.', {
          url: <strong>{'https://example.com/api/users/${key}'}</strong>,
          key: <code>{'${key}'}</code>,
          replacement: <strong>jane</strong>,
        })}
      </p>
      <p>{t('This is the resulting JSON document:')}</p>
      <pre>{exampleJSON}</pre>

      <Row>
        <Col md={4}>
          <h5 style={{ marginBottom: 10 }}>{t('Configuration')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value JSONPath')}: <code>$.user.full_name</code>
            <br />
            {t('Multi value JSONPath')}: <em>empty</em>
            <br />
          </p>
        </Col>
        <Col md={8}>
          <h5 style={{ marginBottom: 10 }}>{t('Result')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value')}: <code>{t('Jane Doe')}</code>
            <br />
            {t('Multi value')}:
          </p>
          <pre>{noMultiResult}</pre>
        </Col>
      </Row>
      <Row>
        <Col md={4}>
          <h5 style={{ marginBottom: 10 }}>{t('Configuration')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value JSONPath')}: <code>$.user.full_name</code>
            <br />
            {t('Multi value JSONPath')}: <code>$.user</code>
            <br />
          </p>
        </Col>
        <Col md={8}>
          <h5 style={{ marginBottom: 10 }}>{t('Result')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value')}: <code>{t('Jane Doe')}</code>
            <br />
            {t('Multi value')}:
          </p>
          <pre>{mapResult}</pre>
        </Col>
      </Row>
      <Row>
        <Col md={4}>
          <h5 style={{ marginBottom: 10 }}>{t('Configuration')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value JSONPath')}: <code>$.user.contact.email</code>
            <br />
            {t('Multi value JSONPath')}: <code>$.user.roles[*]</code>
            <br />
          </p>
        </Col>
        <Col md={8}>
          <h5 style={{ marginBottom: 10 }}>{t('Result')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value')}: <code>jane@example.com</code>
            <br />
            {t('Multi value')}:
          </p>
          <pre>{listResult}</pre>
        </Col>
      </Row>
      <Row>
        <Col md={4}>
          <h5 style={{ marginBottom: 10 }}>{t('Configuration')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value JSONPath')}: <code>$.user.full_name</code>
            <br />
            {t('Multi value JSONPath')}: <code>$.user.contact</code>
            <br />
          </p>
        </Col>
        <Col md={8}>
          <h5 style={{ marginBottom: 10 }}>{t('Result')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('Single value:')} <code>{t('Jane Doe')}</code>
            <br />
            {t('Multi value:')}
          </p>
          <pre>{smallMapResult}</pre>
        </Col>
      </Row>

      <h5 style={{ marginBottom: 10 }}>{t('Pipeline Rule')}</h5>
      <p>{t('This is an example pipeline rule that uses the example data from our last configuration example.')}</p>
      <pre>{pipelineRule}</pre>
    </div>
  );
};

export default HTTPJSONPathAdapterDocumentation;
