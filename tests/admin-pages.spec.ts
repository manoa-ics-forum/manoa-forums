import { test, expect } from './auth-utils';

test('check if user list page exists', async ({ getUserPage } ) => {
  const baseUrl = 'http://localhost:3000';
  const page = await getUserPage('admin@foo.com', 'changeme', 'admin_john');
  page.goto(`${baseUrl}/admin/users`);

  await expect(page).toHaveURL(`${baseUrl}/admin/users`);
});

