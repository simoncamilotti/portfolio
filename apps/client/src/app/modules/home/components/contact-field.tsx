import { type FunctionComponent, useId } from 'react';
import { type Control, Controller, type FieldError } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import type { ContactFormValues } from '../hooks/use-contact-form.hook.js';

type ContactFieldProps = {
  name: keyof ContactFormValues;
  control: Control<ContactFormValues>;
  /** `textarea` for a multi-line field. */
  type?: 'text' | 'email' | 'textarea';
};

export const ContactField: FunctionComponent<ContactFieldProps> = ({
  name,
  control,
  type = 'text',
}) => {
  const { t } = useTranslation('client');
  const errorId = useId();
  const label = t(`contact.form.${name}`);

  // The resolver gives the code of the Zod issue: the text belongs to the translations.
  const errorMessage = (error: FieldError) =>
    error.type === 'too_big' ? t('contact.form.errors.tooLong') : t(`contact.form.errors.${name}`);

  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState: { error } }) => {
        const inputProps = {
          ...field,
          required: true,
          placeholder: label,
          'aria-label': label,
          'aria-invalid': error != null,
          'aria-describedby': error ? errorId : undefined,
        };
        const className =
          'w-full px-3 py-2 rounded-lg border border-input bg-background text-sm focus:outline-hidden focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground';

        return (
          <div>
            {type === 'textarea' ? (
              <textarea {...inputProps} rows={5} className={`${className} resize-none`} />
            ) : (
              <input {...inputProps} type={type} className={className} />
            )}
            {error && (
              <p id={errorId} className="text-xs text-destructive mt-1">
                {errorMessage(error)}
              </p>
            )}
          </div>
        );
      }}
    />
  );
};
