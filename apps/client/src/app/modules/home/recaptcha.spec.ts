const SITE_KEY = 'site-key';

const scripts = () => document.head.querySelectorAll<HTMLScriptElement>('script[src*="recaptcha"]');

describe('recaptcha', () => {
  let runReady: (() => void) | undefined;
  const execute = vi.fn(() => Promise.resolve('token'));

  beforeEach(() => {
    vi.resetModules();
    execute.mockClear();
    scripts().forEach((script) => script.remove());
    window.grecaptcha = {
      ready: (callback) => {
        runReady = callback;
      },
      execute,
      render: vi.fn(),
    };
  });

  it('should wait until reCAPTCHA is ready before asking for a token', async () => {
    const { getRecaptchaToken } = await import('./recaptcha.js');

    const token = getRecaptchaToken(SITE_KEY, 'contact');
    scripts()[0]?.dispatchEvent(new Event('load'));
    await Promise.resolve();
    expect(execute).not.toHaveBeenCalled();

    runReady?.();
    await expect(token).resolves.toBe('token');
    expect(execute).toHaveBeenCalledWith(SITE_KEY, { action: 'contact' });
  });

  it('should load the script once', async () => {
    const { loadRecaptcha } = await import('./recaptcha.js');

    void loadRecaptcha(SITE_KEY);
    void loadRecaptcha(SITE_KEY);

    expect(scripts()).toHaveLength(1);
  });

  it('should try again after a failure', async () => {
    const { loadRecaptcha } = await import('./recaptcha.js');

    const failed = loadRecaptcha(SITE_KEY);
    scripts()[0]?.dispatchEvent(new Event('error'));
    await expect(failed).rejects.toThrow('could not be loaded');
    expect(scripts()).toHaveLength(0);

    void loadRecaptcha(SITE_KEY);
    expect(scripts()).toHaveLength(1);
  });
});
