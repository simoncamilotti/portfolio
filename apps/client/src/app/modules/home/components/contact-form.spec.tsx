import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import i18n from 'i18next';

import type { FormStatus } from '../hooks/use-contact-form.hook.js';
import { ContactForm } from './contact-form.js';

const setStatus = vi.fn();

const renderForm = (status: FormStatus = 'idle') =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ContactForm status={status} setStatus={setStatus} />
    </QueryClientProvider>,
  );

const fill = (label: string, value: string) => {
  const field = screen.getByLabelText(label);
  fireEvent.change(field, { target: { value } });
  fireEvent.blur(field);
};

describe('ContactForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  afterEach(() => i18n.changeLanguage('fr'));

  it('should label every field', () => {
    renderForm();

    for (const label of ['Votre nom', 'Votre email', 'Sujet', 'Votre message']) {
      expect(screen.getByLabelText(label).getAttribute('aria-invalid')).toBe('false');
    }
  });

  it.each([
    ['fr', 'Votre nom', '', 'Le nom est requis'],
    ['fr', 'Votre email', 'abc', 'Adresse email invalide'],
    ['fr', 'Sujet', 'a'.repeat(201), 'Ce texte est trop long'],
    ['en', 'Your name', '', 'Your name is required'],
    ['en', 'Your email', 'abc', 'Invalid email address'],
    ['en', 'Your message', 'short', 'The message must be at least 10 characters long'],
  ])('should explain in %s an error of "%s"', async (language, label, value, message) => {
    await i18n.changeLanguage(language);
    renderForm();

    fill(label, value);

    const error = await screen.findByText(message);
    const field = screen.getByLabelText(label);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('should send a valid message', async () => {
    renderForm();
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Envoyer' });
    expect(submit.disabled).toBe(true);

    fill('Votre nom', 'Ada');
    fill('Votre email', 'ada@example.com');
    fill('Sujet', 'Bonjour');
    fill('Votre message', 'Un message assez long');
    await waitFor(() => expect(submit.disabled).toBe(false));
    fireEvent.click(submit);

    await waitFor(() => expect(setStatus).toHaveBeenLastCalledWith('success'));
  });

  it('should disable the submit button while sending', () => {
    renderForm('loading');

    expect(screen.getByRole<HTMLButtonElement>('button').disabled).toBe(true);
  });

  it('should announce a failure', () => {
    renderForm('error');

    expect(screen.getByRole('alert').textContent).toContain('Une erreur est survenue');
  });

  it('should not show the failure message when status is idle', () => {
    renderForm();

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
