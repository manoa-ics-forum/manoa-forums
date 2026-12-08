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
  await expect(page.locator('.user-account-nav img')).toBeVisible();
});

test('can sign in with an email and see the username in the navbar', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('john@foo.com');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  await expect(page).toHaveURL(/\/forums\/?$/);
  await expect(page.locator('.user-account-nav')).toContainText('JohnDober');
  await expect(page.locator('.user-account-nav')).not.toContainText('john@foo.com');
});

test('can view own profile from the account menu', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('JohnDober');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  await expect(page.locator('.user-account-nav')).toContainText('JohnDober', { timeout: 10000 });
  await page.locator('.user-account-nav .dropdown-toggle').click();
  await page.getByRole('link', { name: 'View Profile' }).click();

  await expect(page).toHaveURL(/\/profile\/?$/);
  await expect(page.getByRole('heading', { name: 'My Profile' })).toBeVisible();
  await expect(page.getByText('JohnDober')).toBeVisible();
  await expect(page.getByText('john@foo.com')).toBeVisible();
});

test('can view another user profile from a post', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/forums`);
  await page.getByRole('link', { name: 'JohnDober', exact: true }).first().click();

  await expect(page).toHaveURL(/\/profile\/JohnDober$/);
  await expect(page.getByRole('heading', { name: 'JohnDober' })).toBeVisible();
  await expect(page.getByRole('img', { name: "JohnDober's profile picture" })).toBeVisible();
  await expect(page.getByRole('link', { name: 'HOW CAN I JOIN UH ESPORTS?' })).toBeVisible();
  await expect(page.getByText('john@foo.com')).toHaveCount(0);
});

test('can open the edit profile form for their account', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('JohnDober');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.locator('.user-account-nav')).toContainText('JohnDober', { timeout: 10000 });

  await page.goto(`${baseUrl}/profile`);
  await page.getByRole('link', { name: 'Edit Profile' }).click();

  await expect(page).toHaveURL(/\/account\/edit-profile\/?$/);
  const usernameInput = page.locator('#profile-username');
  await expect(usernameInput).toHaveValue('JohnDober');
  await usernameInput.fill('admin_john');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('That username is already taken.');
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
