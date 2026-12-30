import { zodResolver } from '@hookform/resolvers/zod';
import { useContactSendMessage } from '@repo/api-client';
import { contactRequestDtoSchema } from '@repo/contracts';
import type { BaseSyntheticEvent } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';

import { getRecaptchaToken, loadRecaptcha } from '../recaptcha.js';

const contactFormSchema = contactRequestDtoSchema.omit({ captchaToken: true });
export type ContactFormValues = z.infer<typeof contactFormSchema>;
export type FormStatus = 'idle' | 'loading' | 'success' | 'error';

export type UseContactFormProps = {
  recaptchaSiteKey: string;
  setStatus: Dispatch<SetStateAction<FormStatus>>;
};

export const useContactForm = ({ recaptchaSiteKey, setStatus }: UseContactFormProps) => {
  useEffect(() => {
    if (recaptchaSiteKey) {
      // A failure here is not shown: sending the form tries again.
      loadRecaptcha(recaptchaSiteKey).catch(() => undefined);
    }
  }, [recaptchaSiteKey]);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isValid },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', subject: '', message: '' },
  });

  const sendContactMutation = useContactSendMessage();

  const onSubmit = async (data: ContactFormValues): Promise<void> => {
    setStatus('loading');

    try {
      const captchaToken = recaptchaSiteKey
        ? await getRecaptchaToken(recaptchaSiteKey, 'contact')
        : '';

      await sendContactMutation.mutateAsync({ data: { ...data, captchaToken } });

      setStatus('success');
      reset();
    } catch {
      setStatus('error');
    }
  };

  return {
    control,
    isValid,
    onSubmit: (form: BaseSyntheticEvent) => handleSubmit(onSubmit)(form),
  };
};
