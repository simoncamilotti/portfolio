import { uniqueUser } from '@repo/e2e-support';

import { createProject, uniqueTitle } from './api.js';
import { expect, test } from './fixtures.js';

test.beforeEach(async ({ signIn }) => {
  await signIn(uniqueUser());
});

test.describe('projects page', () => {
  test('creates a project that shows in the grid', async ({ page }) => {
    const title = uniqueTitle('Projet');

    await page.goto('/projects');
    await page.getByRole('button', { name: 'Nouveau projet' }).click();
    await page.getByRole('dialog').getByLabel('Titre').fill(title);
    await page.getByRole('dialog').getByLabel('Tags').fill('Nx, NestJS');
    await page
      .getByRole('dialog')
      .getByLabel('Lien du dépôt Git')
      .fill('https://github.com/example/e2e');
    await page.getByRole('button', { name: 'Créer' }).click();

    const row = page.getByRole('row').filter({ hasText: title });
    await expect(row).toContainText('NestJS');
    await expect(row.getByRole('link', { name: 'Lien du dépôt Git' })).toHaveAttribute(
      'href',
      'https://github.com/example/e2e',
    );
  });

  test('filters and sorts the grid by title', async ({ page }) => {
    const suffix = uniqueTitle('tri');
    await createProject({ title: `A ${suffix}` });
    await createProject({ title: `B ${suffix}` });
    const titles = page
      .getByRole('row')
      .filter({ hasText: suffix })
      .getByRole('gridcell')
      .filter({ hasText: suffix });

    // The database is never cleaned: filter first, the other rows may be out of the rendered ones.
    await page.goto('/projects');
    const header = page.getByRole('columnheader', { name: 'Titre' });
    await header.hover();
    await header.locator('.ag-header-cell-filter-button').click();
    await page
      .getByRole('textbox', { name: /filter/i })
      .first()
      .fill(suffix);
    await page.keyboard.press('Escape');

    await header.getByText('Titre').click();
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(titles).toHaveText([`A ${suffix}`, `B ${suffix}`]);
    await header.getByText('Titre').click();
    await expect(titles).toHaveText([`B ${suffix}`, `A ${suffix}`]);
  });

  test('edits a project', async ({ page }) => {
    const project = await createProject({ title: uniqueTitle('Projet') });
    const title = uniqueTitle('Projet modifié');

    await page.goto('/projects');
    await page
      .getByRole('row')
      .filter({ hasText: project.title })
      .getByRole('button', { name: 'Modifier le projet' })
      .click();
    await page.getByRole('dialog').getByLabel('Titre').fill(title);
    await page.getByRole('button', { name: 'Mettre à jour' }).click();

    await expect(page.getByRole('row').filter({ hasText: title })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: project.title })).toBeHidden();
  });

  test('clears a link left empty', async ({ page }) => {
    const project = await createProject({
      title: uniqueTitle('Projet'),
      repoUrl: 'https://github.com/example/e2e',
    });
    const row = page.getByRole('row').filter({ hasText: project.title });

    await page.goto('/projects');
    await expect(row.getByRole('link')).toHaveCount(1);
    await row.getByRole('button', { name: 'Modifier le projet' }).click();
    await page.getByRole('dialog').getByLabel('Lien du dépôt Git').clear();
    await page.getByRole('button', { name: 'Mettre à jour' }).click();
    await expect(page.getByText('Projet mis à jour')).toBeVisible();

    await page.reload();
    await expect(row).toBeVisible();
    await expect(row.getByRole('link')).toHaveCount(0);
  });

  test('deletes a project after confirmation', async ({ page }) => {
    const project = await createProject({ title: uniqueTitle('Projet') });
    const row = page.getByRole('row').filter({ hasText: project.title });

    await page.goto('/projects');
    await row.getByRole('button', { name: 'Supprimer le projet' }).click();
    await page.getByRole('button', { name: 'Supprimer', exact: true }).click();

    await expect(page.getByText('Projet supprimé')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('columnheader', { name: 'Titre' })).toBeVisible();
    await expect(row).toBeHidden();
  });
});
