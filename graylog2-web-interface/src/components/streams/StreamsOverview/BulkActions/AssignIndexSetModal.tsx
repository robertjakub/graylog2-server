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

import * as React from 'react';
import { Formik, Form } from 'formik';

import { Streams } from '@graylog/server-api';

import type { IndexSet } from 'stores/indices/IndexSetsStore';
import type FetchError from 'logic/errors/FetchError';
import IndexSetSelect from 'components/streams/IndexSetSelect';
import UserNotification from 'util/UserNotification';
import { Modal } from 'components/bootstrap';
import ModalSubmit from 'components/common/ModalSubmit';
import useSelectedEntities from 'components/common/EntityDataTable/hooks/useSelectedEntities';
import useTranslation from 'i18n/useTranslation';

type ModalProps = {
  indexSets: Array<IndexSet>;
  refetchStreams: () => void;
  toggleShowModal: () => void;
};

type AssignIndexSetFormValues = {
  index_set_id: string | undefined;
};

const AssignIndexSetModal = ({ toggleShowModal, indexSets, refetchStreams }: ModalProps) => {
  const { t } = useTranslation();
  const { selectedEntities, setSelectedEntities } = useSelectedEntities();
  const modalTitle = t('{count, plural, one{Assign Index Set To # Stream} other{Assign Index Set To # Streams}}', {
    count: selectedEntities.length,
  });
  const onSubmit = ({ index_set_id: indexSetId }: AssignIndexSetFormValues) =>
    Streams.assignToIndexSet(indexSetId, selectedEntities)
      .then(() => {
        refetchStreams();
        UserNotification.success(
          t(
            '{count, plural, one{Index set was assigned to # stream successfully.} other{Index set was assigned to # streams successfully.}}',
            {
              count: selectedEntities.length,
            },
          ),
          t('Success'),
        );
        setSelectedEntities([]);
        toggleShowModal();
      })
      .catch((error: FetchError) => {
        UserNotification.error(t('Assigning index set failed with status: {error}', { error }), t('Error'));
      });

  const validate = ({ index_set_id }: AssignIndexSetFormValues) => {
    let errors = {};

    if (!index_set_id) {
      errors = { ...errors, index_set_id: t('Index set is required') };
    }

    return errors;
  };

  return (
    <Modal onHide={toggleShowModal} show>
      <Formik initialValues={{ index_set_id: undefined }} onSubmit={onSubmit} validate={validate}>
        {({ isSubmitting, isValidating }) => (
          <Form>
            <Modal.Header>
              <Modal.Title>{modalTitle}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <IndexSetSelect
                indexSets={indexSets}
                help={t('Messages that match the selected streams will be written to the configured index set.')}
              />
            </Modal.Body>
            <Modal.Footer>
              <ModalSubmit
                submitButtonText={t('Assign index set')}
                submitLoadingText={t('Assigning index set...')}
                onCancel={toggleShowModal}
                disabledSubmit={isValidating}
                isSubmitting={isSubmitting}
              />
            </Modal.Footer>
          </Form>
        )}
      </Formik>
    </Modal>
  );
};

export default AssignIndexSetModal;
