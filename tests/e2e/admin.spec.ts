import { expect, test } from '@playwright/test';

const ROUTES = ['', '/projects', '/projects/new', '/categories', '/blogs', '/blog-categories', '/blog-tags', '/services', '/testimonials', '/team', '/media', '/enquiries', '/pages', '/pages/home', '/navigation', '/settings', '/users', '/activity', '/account'];
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

test('every admin page sends signed-out visitors to the sign-in page', async ({ request }) => {
  for (const route of ROUTES) {
    const response = await request.get(`/admin${route}`, { maxRedirects: 0 });
    expect(response.status(), route).toBe(307);
    expect(new URL(response.headers().location, 'http://x').pathname).toBe('/admin/login');
  }
  for (const path of ['/preview/projects/00000000-0000-4000-8000-000000000000', '/preview/blog/00000000-0000-4000-8000-000000000000']) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(await response.text(), path).not.toContain('Edit');
  }
});

test('a forged session cookie does not open the panel', async ({ page, context, baseURL }) => {
  const ref = new URL(URL_!).hostname.split('.')[0];
  const fake = { access_token: 'x.y.z', refresh_token: 'x', expires_at: 9999999999, expires_in: 3600, token_type: 'bearer', user: { id: 'x', role: 'super_admin' } };
  await context.addCookies([{ name: `sb-${ref}-auth-token`, value: `base64-${Buffer.from(JSON.stringify(fake)).toString('base64url')}`, url: baseURL! }]);
  await page.goto('/admin/projects');
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('wrong credentials are refused with a clear message', async ({ page }) => {
  await page.goto('/admin/login?next=/admin/projects');
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('That email and password do not match.')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login/);
});

test('expired email links return to sign in', async ({ page }) => {
  await page.goto('/admin/auth/callback?code=invalid&next=https://evil.example');
  await expect(page).toHaveURL(/\/admin\/login\?error=link/);
  await expect(page.getByText('That link has expired')).toBeVisible();
});

test('the public API key cannot read private tables or change content', async ({ request }) => {
  const headers = { apikey: KEY!, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  for (const table of ['enquiries', 'enquiry_notes', 'profiles', 'media', 'activity_logs']) expect((await request.get(`${URL_}/rest/v1/${table}?select=id&limit=1`, { headers })).status(), table).toBe(401);
  // Filters match nothing, so even a misconfigured database would be left untouched.
  const none = 'id=eq.00000000-0000-4000-8000-000000000000';
  for (const table of ['projects', 'blogs', 'services', 'site_settings', 'pages']) {
    expect((await request.patch(`${URL_}/rest/v1/${table}?${none}`, { headers, data: { created_at: '2026-01-01' } })).status(), `update ${table}`).toBe(401);
    expect((await request.delete(`${URL_}/rest/v1/${table}?${none}`, { headers })).status(), `delete ${table}`).toBe(401);
  }
  const upload = await request.post(`${URL_}/storage/v1/object/media/uploads/2026/blocked.png`, { headers: { apikey: KEY!, 'Content-Type': 'image/png' }, data: Buffer.from('x') });
  expect(upload.ok()).toBe(false);
});
