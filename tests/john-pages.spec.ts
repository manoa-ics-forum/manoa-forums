import { test, expect } from './auth-utils';

test.slow();

test('can sign in with a username', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('JohnDober');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  await expect(page).toHaveURL(/\/forums\/?$/);
  await expect(page.locator('.user-account-nav')).toContainText('JohnDober');
});

test('can authenticate a specific user', async ({ getUserPage }) => {

  // Call the getUserPage fixture with users signin info to get authenticated session for user
  const customUserPage = await getUserPage('john@foo.com', 'changeme');

  // Navigate to the home page and wait for post-login indicator
  await customUserPage.goto('http://localhost:3000/');
  await expect(
    customUserPage.getByRole('button', { name: 'john@foo.com' })
  ).toBeVisible({ timeout: 10000 });

  // Now check for navigation links and headings
  await expect(
    customUserPage.getByRole('link', { name: 'Add Stuff' })
  ).toBeVisible({ timeout: 5000 });
  await expect(
    customUserPage.getByRole('link', { name: 'List Stuff' })
  ).toBeVisible({ timeout: 5000 });

  await customUserPage.getByRole('link', { name: 'Add Stuff' }).click();
  await expect(
    customUserPage.getByRole('heading', { name: 'Add Stuff' })
  ).toBeVisible({ timeout: 5000 });

  await customUserPage.getByRole('link', { name: 'List Stuff' }).click();
  await expect(
    customUserPage.getByRole('heading', { name: 'Stuff' })
  ).toBeVisible({ timeout: 5000 });

});
