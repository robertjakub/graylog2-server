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
import { translate } from 'i18n/translate';

import { ReadOnlyFormGroup } from 'components/common';
import { Well } from 'components/bootstrap';
import usePluggableLicenseCheck from 'hooks/usePluggableLicenseCheck';
import useTranslation from 'i18n/useTranslation';

import styles from '../event-notification-types/EmailNotificationSummary.css';

type EmailNotificationDetailsProps = {
  notification: any;
};

const EmailNotificationDetails = ({ notification }: EmailNotificationDetailsProps) => {
  const { t } = useTranslation();
  const recipients = (
    <ReadOnlyFormGroup
      label={t('Email Recipients')}
      value={
        notification.config.email_recipients.join(', ') ||
        'No email addresses are configured to receive this notification.'
      }
    />
  );
  const recipientLookupInfo = (
    <>
      <ReadOnlyFormGroup
        label={t('Email Recipients Lookup Table Name')}
        value={notification.config.recipients_lut_name}
      />
      <ReadOnlyFormGroup
        label={t('Email Recipients Lookup Table Key')}
        value={notification.config.recipients_lut_key}
      />
    </>
  );
  const ccEmails = (
    <ReadOnlyFormGroup
      label={t('CC Emails')}
      value={
        notification.config.cc_emails.join(', ') || "No email addresses are configured to be cc'd on this notification."
      }
    />
  );
  const ccLookupInfo = (
    <>
      <ReadOnlyFormGroup label={t('CC Emails Lookup Table Name')} value={notification.config.cc_emails_lut_name} />
      <ReadOnlyFormGroup label={t('CC Emails Lookup Table Key')} value={notification.config.cc_emails_lut_key} />
    </>
  );

  const bccEmails = (
    <ReadOnlyFormGroup
      label={t('BCC Emails')}
      value={
        notification.config.bcc_emails.join(', ') ||
        "No email addresses are configured to be bcc'd on this notification."
      }
    />
  );
  const bccLookupInfo = (
    <>
      <ReadOnlyFormGroup label={t('BCC Emails Lookup Table Name')} value={notification.config.bcc_emails_lut_name} />
      <ReadOnlyFormGroup label={t('BCC Emails Lookup Table Key')} value={notification.config.bcc_emails_lut_key} />
    </>
  );
  const sender = <ReadOnlyFormGroup label={t('Sender')} value={notification.config.sender} />;
  const senderLookupInfo = (
    <>
      <ReadOnlyFormGroup label={t('Sender Lookup Table Name')} value={notification.config.sender_lut_name} />
      <ReadOnlyFormGroup label={t('Sender Lookup Table Key')} value={notification.config.sender_lut_key} />
    </>
  );
  const replyTo = <ReadOnlyFormGroup label={t('Reply-To')} value={notification.config.reply_to} />;
  const replyToLookupInfo = (
    <>
      <ReadOnlyFormGroup label={t('Reply-To Lookup Table Name')} value={notification.config.reply_to_lut_name} />
      <ReadOnlyFormGroup label={t('Reply-To Lookup Table Key')} value={notification.config.reply_to_lut_key} />
    </>
  );

  return (
    <>
      <ReadOnlyFormGroup
        label={t('Send as Single Email')}
        value={notification.config.single_email ? translate('Yes') : translate('No')}
      />
      <ReadOnlyFormGroup
        label={t('Use Lookup Table for Sender')}
        value={notification.config.lookup_sender_email ? 'Yes' : 'No'}
      />
      {notification.config.lookup_sender_email ? senderLookupInfo : sender}
      <ReadOnlyFormGroup label={t('Subject')} value={notification.config.subject} />
      <ReadOnlyFormGroup
        label={t('Use Lookup Table for Reply-To')}
        value={notification.config.lookup_reply_to_email ? 'Yes' : 'No'}
      />
      {notification.config.lookup_reply_to_email ? replyToLookupInfo : replyTo}
      <ReadOnlyFormGroup
        label={t('User Recipients')}
        value={notification.config.user_recipients.join(', ') || 'No users will receive this notification.'}
      />
      <ReadOnlyFormGroup
        label={t('Use Lookup Table for Email Recipients')}
        value={notification.config.lookup_recipient_emails ? 'Yes' : 'No'}
      />
      {notification.config.lookup_recipient_emails ? recipientLookupInfo : recipients}
      <ReadOnlyFormGroup
        label={t('CC Users')}
        value={notification.config.cc_users.join(', ') || "No users will be cc'd on this notification."}
      />
      <ReadOnlyFormGroup
        label={t('Use Lookup Table for CC Emails')}
        value={notification.config.lookup_cc_emails ? 'Yes' : 'No'}
      />
      {notification.config.lookup_cc_emails ? ccLookupInfo : ccEmails}
      <ReadOnlyFormGroup
        label={t('BCC Users')}
        value={notification.config.bcc_users.join(', ') || "No users will be bcc'd on this notification."}
      />
      <ReadOnlyFormGroup
        label={t('Use Lookup Table for BCC Emails')}
        value={notification.config.lookup_bcc_emails ? 'Yes' : 'No'}
      />
      {notification.config.lookup_bcc_emails ? bccLookupInfo : bccEmails}
      <ReadOnlyFormGroup label={t('Time Zone')} value={notification.config.time_zone} />
      <ReadOnlyFormGroup
        label={t('Email Body')}
        value={
          <Well bsSize="small" className={styles.bodyPreview}>
            {notification.config.body_template || <em>{t('Empty body')}</em>}
          </Well>
        }
      />
      <ReadOnlyFormGroup
        label={t('Email HTML Body')}
        value={
          <Well bsSize="small" className={styles.bodyPreview}>
            {notification.config.html_body_template || <em>{t('Empty body')}</em>}
          </Well>
        }
      />
      {usePluggableLicenseCheck('/license/security')?.data?.valid && (
        <ReadOnlyFormGroup
          label={t('Include Event Procedure in Email Body')}
          value={notification.config.include_event_procedure ? 'Yes' : 'No'}
        />
      )}
    </>
  );
};

export default EmailNotificationDetails;
