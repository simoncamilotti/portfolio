import { Loader2, Send } from 'lucide-react';
import type { Dispatch, FunctionComponent, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';

import { getConfig } from '../../../../config/config.js';
import { type FormStatus, useContactForm } from '../hooks/use-contact-form.hook.js';
import { ContactField } from './contact-field.js';

type ContactFormProps = {
  status: FormStatus;
  setStatus: Dispatch<SetStateAction<FormStatus>>;
};

export const ContactForm: FunctionComponent<ContactFormProps> = ({ status, setStatus }) => {
  const { t } = useTranslation('client');
  const { recaptchaSiteKey } = getConfig();

  const { isValid, control, onSubmit } = useContactForm({
    recaptchaSiteKey,
    setStatus,
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ContactField name="name" control={control} />
        <ContactField name="email" type="email" control={control} />
      </div>
      <ContactField name="subject" control={control} />
      <ContactField name="message" type="textarea" control={control} />

      {status === 'error' && (
        <p role="alert" className="text-sm text-destructive">
          {t('contact.error')}
        </p>
      )}

      <button
        type="submit"
        disabled={!isValid || status === 'loading'}
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
      >
        {status === 'loading' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Send className="w-4 h-4" />
        )}
        {t('contact.form.submit')}
      </button>
    </form>
  );
};
