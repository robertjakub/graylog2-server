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
import useProductName from 'brand-customization/useProductName';
import useTranslation from 'i18n/useTranslation';

/**
 * The Data Nodes intro sentence, shared by the migration, upgrade,
 * cluster-management and certificate-management pages. Kept as one component
 * so the {product}-parameterized catalog key stays in a single place and the
 * expression-bodied pages can render it without calling hooks themselves.
 */
const DataNodesIntro = () => {
  const { t } = useTranslation();
  const productName = useProductName();

  return t(
    '{product} Data Nodes offer a better integration with {product} and simplify future updates. They allow you to index and search through all the messages in your {product} message database.',
    { product: productName },
  );
};

export default DataNodesIntro;
