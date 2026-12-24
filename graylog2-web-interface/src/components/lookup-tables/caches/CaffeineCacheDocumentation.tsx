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

import { Accordion, AccordionItem } from 'components/common';
import useProductName from 'brand-customization/useProductName';
import useTranslation from 'i18n/useTranslation';

const CaffeineCacheDocumentation = () => {
  const { t } = useTranslation();
  const productName = useProductName();

  const accordionItems = [
    {
      value: 'cache_size',
      label: 'Cache Size',
      content: <p>{t('Every cache has a maximum number of entries, unbounded caches are not supported.')}</p>,
    },
    {
      value: 'time_based_expiration',
      label: 'Time Based Expiration',
      content: (
        <div>
          <h5 style={{ marginBottom: 10 }}>{t('Expire after access')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('The cache will remove entries after a fixed time since they have been used the last time.')}
            <br />
            {t('This results in the cache behaving as a space limited least recently used cache.')}
          </p>

          <h5 style={{ marginBottom: 10 }}>{t('Expire after write')}</h5>
          <p style={{ marginBottom: 10, padding: 0 }}>
            {t('The cache will remove entries after a fixed time since they have been entered into the cache.')}
            <br />
            {t(
              'This results in entries that are never older than the given time, which can be important for regularly changing data, such as configuration state of external systems.',
            )}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div>
      <p>{t('The in-memory cache maintains recently used values from data adapters.')}</p>
      <p>
        {t(
          'Please make sure your {product} servers have enough heap to accommodate the cached entries and monitor the cache efficiency.',
          { product: productName },
        )}
      </p>

      <p>
        {t('The cache is local to each {product} server, they do not share the entries.', { product: productName })}
      </p>
      <p>
        {t('For example, if you have two servers, they will maintain a completely independent cache from each other.')}
      </p>

      <hr />

      <Accordion id="caffeine-cache-documentation" defaultActiveKey="cache_size">
        {accordionItems.map(({ value, label, content }) => (
          <AccordionItem key={value} id={value} name={label}>
            {content}
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
};

export default CaffeineCacheDocumentation;
