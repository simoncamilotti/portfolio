let loading: Promise<void> | undefined;

/** Loads the reCAPTCHA v3 script once; after a failure, the next call tries again. */
export const loadRecaptcha = (siteKey: string): Promise<void> => {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`;
    script.async = true;
    // The script only defines `grecaptcha.ready`: the rest of the API is loaded after it.
    script.onload = () => window.grecaptcha.ready(resolve);
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error('reCAPTCHA could not be loaded'));
    };
    document.head.appendChild(script);
  });

  return loading;
};

export const getRecaptchaToken = async (siteKey: string, action: string): Promise<string> => {
  await loadRecaptcha(siteKey);

  return window.grecaptcha.execute(siteKey, { action });
};
