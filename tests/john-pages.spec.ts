import { test, expect } from './auth-utils';
import { PrismaClient } from '@prisma/client';

test.slow();

test('can show sign in/out pages', async ({ page }) => {
  const baseUrl = 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await expect(page).toHaveURL(`${baseUrl}/auth/signin`);
  await page.goto(`${baseUrl}/auth/signout`);
  await expect(page).toHaveURL(`${baseUrl}/auth/signout`);
});

test('can sign in with a username', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('JohnDober');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  await expect(page).toHaveURL(`${baseUrl}/forums`);
  await expect(page.locator('.user-account-nav')).toContainText('JohnDober');
  await expect(page.locator('.user-account-nav img')).toBeVisible();
});

test('can sign in with an email and see the username in the navbar', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/auth/signin`);
  await page.locator('input[name="email"]').fill('john@foo.com');
  await page.locator('input[name="password"]').fill('changeme');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();

  await expect(page).toHaveURL(`${baseUrl}/forums`);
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

  await expect(page).toHaveURL(`${baseUrl}/profile/JohnDober`);
  await expect(page.getByRole('heading', { name: 'JohnDober' })).toBeVisible();
});

test('can view another user profile from a post', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
  await page.goto(`${baseUrl}/forums`);
  await page.getByRole('link', { name: 'JohnDober', exact: true }).first().click();
  await expect(page).toHaveURL(`${baseUrl}/profile/JohnDober`);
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

  await expect(page).toHaveURL(`${baseUrl}/account/edit-profile`);
  const usernameInput = page.locator('#profile-username');
  await expect(usernameInput).toHaveValue('JohnDober');
  await usernameInput.fill('admin_john');
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.locator('p[role="alert"]')).toHaveText('That username is already taken.');
});

test('can authenticate a specific user', async ({ getUserPage }) => {

  // Call the getUserPage fixture with users signin info to get authenticated session for user
  const customUserPage = await getUserPage('john@foo.com', 'changeme', 'JohnDober');

  // Navigate to the home page and wait for post-login indicator
  await customUserPage.goto('http://localhost:3000/');
  await expect(
    customUserPage.getByRole('button', { name: 'JohnDober' })
  ).toBeVisible({ timeout: 15000 });
  const navbar = customUserPage.locator('#basic-navbar-nav');
  // Now check for navigation links and headings
  await expect(
    navbar.getByRole('link', {
    name: 'View Forums',
    exact: true
  })).toBeVisible({ timeout: 10000 });

  await expect(
    navbar.getByRole('link', {
    name: 'Create Post',
    exact: true
  })).toBeVisible({ timeout: 10000 });
});

test('check signup form', async ({ page }) => {
  const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';;
  await page.goto(`${baseUrl}/auth/signup`);
  await expect(page).toHaveURL(`${baseUrl}/auth/signup`);
  await page.locator('input[name="username"]').fill('TestJohn');
  await page.locator('input[name="email"]').fill('testJohn@foo.com');
  await page.locator('input[name="password"]').fill('changeme');
  await page.locator('input[name="confirmPassword"]').fill('changeme');
  await page.getByRole('button', { name: 'Create Account' }).click();
});

test('check create-post form', async ({getUserPage}) => {
    const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';;
    const customUserPage = await getUserPage('john@foo.com', 'changeme', 'JohnDober');
    await customUserPage.goto(`${baseUrl}/create-post`);
    await customUserPage.locator('#post-title').fill('test');
    await customUserPage.locator('#post-content').fill('test test test');
    await customUserPage.locator('#post-category').selectOption('OTHER');
    const postButton = customUserPage.getByRole('button', { name: 'Post' });

    await expect(postButton).toBeVisible({ timeout: 10000 });
    postButton.click();
    await expect(customUserPage).toHaveURL(`${baseUrl}/forums`);
});
