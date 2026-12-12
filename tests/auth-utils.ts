import { test as base, expect, Page } from '@playwright/test';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Base configuration
const BASE_URL = process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:3000';
const SESSION_STORAGE_PATH = path.join(__dirname, 'playwright-auth-sessions');

// Ensure session directory exists
if (!fs.existsSync(SESSION_STORAGE_PATH)) {
  fs.mkdirSync(SESSION_STORAGE_PATH, { recursive: true });
}

// Define our custom fixtures
interface AuthFixtures {
  getUserPage: (email: string, password: string, username: string) => Promise<Page>;
}

/**
 * Authenticate using the UI with robust waiting and error handling
 */
async function authenticateWithUI(
  page: Page,
  email: string,
  username: string,
  password: string
): Promise<void> {
  console.log(`→ Authenticating ${email} via UI...`);

  await page.goto(`${BASE_URL}/auth/signin`);

  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);

  await page.getByRole('button', {
    name: 'Sign In',
    exact: true,
  }).click();

  // Wait for the successful login redirect.
  await expect(page).toHaveURL(`${BASE_URL}/forums`, {
    timeout: 15000,
  });

  // Verify the authenticated user in the navbar.
  await expect(
    page.getByRole('button', { name: username, exact: true })
  ).toBeVisible({ timeout: 15000 });

  // Make sure the login form did not report an error.
  await expect(
    page.getByText('Unable to sign in. Please try again.')
  ).toHaveCount(0);

  console.log(`✓ Successfully authenticated ${email}`);
}

/**
 * Helper to fill form fields with retry logic
 */
async function fillFormWithRetry(
  page: Page,
  fields: Array<{ selector: string; value: string }>
): Promise<void> {
  for (const field of fields) {
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        const element = page.locator(field.selector);
        await element.waitFor({ state: 'visible', timeout: 2000 });
        await element.clear();
        await element.fill(field.value);
        await element.evaluate((el) => el.blur()); // Trigger blur event
        break;
      } catch {
        attempts++;
        if (attempts >= maxAttempts) {
          throw new Error(`Failed to fill field ${field.selector} after ${maxAttempts} attempts`);
        }
        await page.waitForTimeout(500);
      }
    }
  }
}

// Create custom test with authenticated fixtures
export const test = base.extend<AuthFixtures>({
  getUserPage: async ({ browser }, fixtureCallback) => {
    const createUserPage = async (email: string, password: string, username: string) => {
      const context = await browser.newContext();
      const page = await context.newPage();

      await authenticateWithUI(page, email, username, password, `session-${email}`);
      return page;
    };

    await fixtureCallback(createUserPage);
  },
});

export { expect } from '@playwright/test';
