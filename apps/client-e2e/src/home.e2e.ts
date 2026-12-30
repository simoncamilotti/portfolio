import { expect, test } from '@playwright/test';

import { createProject, setFeatureFlag, uniqueTitle } from './api.js';

test.describe('home page', () => {
  test('displays the hero, the navigation, the CV and the footer', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toContainText('Software Engineer');
    await expect(page.getByRole('link', { name: 'CV', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Contact', exact: true })).toBeVisible();
    await expect(page.getByText('Curriculum Vitae')).toBeVisible();
    await expect(page.getByText('Tous droits réservés')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Dashboard' })).toBeHidden();
  });

  test('names its links and has a single main landmark around the page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('link', { name: 'GitHub' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Portfolio' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('does not move the content when the system asks for reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      new MutationObserver((mutations) => {
        for (const { target } of mutations) {
          if ((target as HTMLElement).style?.transform.includes('translateY')) {
            document.documentElement.dataset['moved'] = 'true';
          }
        }
      }).observe(document, { subtree: true, attributeFilter: ['style'] });
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('section > div').nth(1).locator('> div')).toHaveCSS('opacity', '1');
    await expect(page.locator('html')).not.toHaveAttribute('data-moved');
  });

  test('keeps a margin around the content on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    for (const element of [
      page.getByRole('link', { name: 'Portfolio' }),
      page.getByRole('heading', { level: 1 }),
      page.getByText('Tous droits réservés'),
    ]) {
      expect((await element.boundingBox())?.x).toBeGreaterThanOrEqual(16);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test('shows the projects when the feature flag is enabled', async ({ page }) => {
    const title = uniqueTitle('Projet');
    await createProject(title);
    await setFeatureFlag('projects', true);

    await page.goto('/');

    await expect(
      page.getByRole('navigation').getByRole('link', { name: 'Projets', exact: true }),
    ).toBeVisible();
    await expect(page.getByText(title)).toBeVisible();
  });

  test('hides the projects when the feature flag is disabled', async ({ page }) => {
    const title = uniqueTitle('Projet');
    await createProject(title);
    await setFeatureFlag('projects', false);

    await page.goto('/');

    await expect(page.getByText('Curriculum Vitae')).toBeVisible();
    await expect(
      page.getByRole('navigation').getByRole('link', { name: 'Projets', exact: true }),
    ).toBeHidden();
    await expect(page.getByText(title)).toBeHidden();
  });

  test('sends unknown routes back home', async ({ page }) => {
    await page.goto('/unknown-page');

    await expect(page).toHaveURL('/');
  });
});
