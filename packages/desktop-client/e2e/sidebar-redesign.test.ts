import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';
import { ConfigurationPage } from './page-models/configuration-page';

test.describe('Redesigned sidebar', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
    await page.goto('/');
    await new ConfigurationPage(page).createTestFile();
  });

  test.afterEach(async () => {
    await page?.close();
  });

  test('opens the command bar from the sidebar with the keyboard', async () => {
    const sidebar = page.getByRole('navigation', { name: 'Sidebar' });
    const search = sidebar.getByRole('button', { name: 'Search', exact: true });
    await search.press('Enter');
    const commandBar = page.getByRole('combobox', { name: 'Command Bar' });
    await expect(commandBar).toBeFocused();
    await commandBar.fill('reports');
    await commandBar.press('Enter');
    await expect(page.getByTestId('reports-page')).toBeVisible();
    await expect(
      sidebar.getByRole('link', { name: 'Reports' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  test('cycles appearance and can collapse and pin the sidebar', async () => {
    const sidebar = page.getByRole('navigation', { name: 'Sidebar' });
    const appearance = page.locator('[data-theme]');
    await expect(appearance).toHaveAttribute('data-theme', 'auto');

    for (const [label, mode] of [
      ['System', 'light'],
      ['Light', 'dark'],
      ['Dark', 'auto'],
    ]) {
      await sidebar
        .getByRole('button', { name: new RegExp(`^Appearance: ${label}\\.`) })
        .click();
      await expect(appearance).toHaveAttribute('data-theme', mode);
    }

    await sidebar.getByRole('button', { name: 'Collapse sidebar' }).click();
    const sidebarMenu = page.getByRole('button', { name: 'Sidebar menu' });
    await expect(sidebarMenu).toBeVisible();
    await sidebarMenu.press('Enter');
    await sidebar.getByRole('button', { name: 'Pin sidebar' }).click();
    await expect(sidebarMenu).toHaveCount(0);
    await expect(
      sidebar.getByRole('button', { name: 'Collapse sidebar' }),
    ).toBeVisible();
  });

  test('keeps the account tree searchable and keyboard navigable', async () => {
    const sidebar = page.getByRole('navigation', { name: 'Sidebar' });
    const tree = sidebar.getByRole('treegrid', { name: 'On budget' });
    await sidebar.getByRole('button', { name: 'Find account' }).click();
    const search = sidebar.getByRole('textbox', { name: 'Find account' });
    await search.fill('Ally');
    await expect(tree.getByRole('row')).toHaveCount(1);
    const account = tree.getByRole('row', { name: 'Ally Savings' });
    await account.press('Enter');
    await expect(page).toHaveURL(/\/accounts\/[^/]+$/);
    await search.press('Escape');
    await expect(search).toHaveCount(0);
    await expect(tree.getByRole('row').first()).toBeVisible();
    await sidebar
      .getByRole('button', { name: 'Collapse On budget' })
      .press('Enter');
    await expect(tree).toHaveCount(0);
  });

  test('allows opting back into the classic sidebar', async () => {
    const sidebar = page.getByRole('navigation', { name: 'Sidebar' });
    await sidebar.getByRole('link', { name: 'Settings' }).click();
    await page.getByRole('link', { name: 'Experimental' }).click();
    const toggle = page.getByRole('checkbox', { name: 'Redesigned sidebar' });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(sidebar).toHaveCount(0);
    await expect(page.getByTestId('sidebar-primary-buttons')).toBeVisible();
    await toggle.click();
    await expect(sidebar).toBeVisible();
  });
});
