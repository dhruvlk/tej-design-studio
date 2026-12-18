import { expect, test, type Page } from '@playwright/test';

const PAGES = ['/', '/about', '/projects', '/projects/contemporary-urban-residence', '/projects/minimalist-luxury-villa', '/blog', '/blog/designing-with-daylight', '/contact', '/admin/login', '/admin/forgot-password'];
const WIDTHS = [375, 430, 768, 1280, 1440, 1920];

function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('response', (r) => r.status() >= 400 && r.url().includes('localhost') && problems.push(`${r.status()} ${r.url()}`));
  return problems;
}

for (const path of PAGES) {
  test(`renders cleanly at every width: ${path}`, async ({ page }) => {
    test.setTimeout(180_000);
    const problems = watch(page);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const height = await page.evaluate(() => document.body.scrollHeight);
      for (let y = 0; y < height; y += 600) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
        await page.waitForTimeout(60);
      }
      // Lazy images inside closed dialogs and hidden slides never load, so only visible ones count.
      await page.waitForFunction(() => [...document.images].every((i) => i.complete || !i.checkVisibility({ visibilityProperty: true })));
      await page.waitForTimeout(900);
      const state = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
        noAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
        h1: document.querySelectorAll('h1').length,
      }));
      expect(state, `${path} at ${width}px`).toEqual({ overflow: 0, broken: [], noAlt: 0, h1: 1 });
      // Every reveal must finish its fade; one that never does would leave content invisible.
      const hidden = () => page.locator('[data-reveal]').evaluateAll((all) => all.filter((e) => Number(getComputedStyle(e).opacity) < 0.99).map((e) => e.outerHTML.slice(0, 160)));
      await expect.poll(hidden, { message: `${path} at ${width}px` }).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
}

test('every internal link on the main pages works', async ({ page, request }) => {
  const links = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!.split('#')[0]))) if (href) links.add(href);
  }
  expect(links.size).toBeGreaterThan(20);
  for (const href of links) expect((await request.get(href)).status(), href).toBe(200);
});

test('desktop menu, sticky bar and navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.getByRole('banner').getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/\/about$/);
  await page.mouse.wheel(0, 900);
  const sticky = page.locator('div.fixed').filter({ has: page.locator('nav[aria-label="Main, sticky"]') });
  await expect(sticky).toHaveClass(/translate-y-0/);
  await sticky.getByRole('button', { name: 'Open menu' }).click();
  await sticky.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page).toHaveURL(/\/contact$/);
});

test('mobile menu opens, closes with Escape and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const button = page.locator('header.sticky button[aria-controls="mobile-nav"]');
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  await page.locator('#mobile-nav').getByRole('link', { name: 'Projects', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
});

test('hero slider moves with arrows and dots', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const dots = page.getByRole('button', { name: /^Show slide/ });
  await page.getByRole('button', { name: 'Next slide' }).click();
  await expect(dots.nth(1)).toHaveAttribute('aria-current', 'true');
  await dots.nth(0).click();
  await expect(dots.nth(0)).toHaveAttribute('aria-current', 'true');
});

test('project filters and show more', async ({ page }) => {
  await page.goto('/projects');
  const tiles = page.locator('[data-tile]');
  await expect(tiles).toHaveCount(9);
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect(tiles).toHaveCount(12);
  await page.getByRole('button', { name: 'Hospitality', exact: true }).click();
  await expect(page).toHaveURL(/category=hospitality/);
  await expect.poll(() => tiles.count()).toBeLessThan(9);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Hospitality', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('gallery viewer: keyboard, buttons and close', async ({ page }) => {
  await page.goto('/projects/minimalist-luxury-villa');
  await page.getByRole('button', { name: /^Enlarge image/ }).first().click();
  const viewer = page.getByRole('dialog', { name: 'Image viewer' });
  await expect(viewer).toContainText('1 /');
  await page.keyboard.press('ArrowRight');
  await expect(viewer).toContainText('2 /');
  await viewer.getByRole('button', { name: 'Previous image' }).click();
  await expect(viewer).toContainText('1 /');
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
});

test('SEO: titles, descriptions, canonical, structured data, sitemap and robots', async ({ page, request }) => {
  const titles = new Set<string>();
  const open = PAGES.filter((p) => !p.startsWith('/admin'));
  for (const path of open) {
    await page.goto(path);
    titles.add(await page.title());
    expect((await page.locator('meta[name="description"]').getAttribute('content'))!.length, path).toBeGreaterThan(40);
    expect(new URL((await page.locator('link[rel="canonical"]').getAttribute('href'))!).pathname).toBe(path);
    expect(await page.locator('meta[property="og:image"]').first().getAttribute('content'), path).toBeTruthy();
    for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) JSON.parse(json);
  }
  expect(titles.size).toBe(open.length);
  expect(await (await request.get('/sitemap.xml')).text()).toContain('/projects/minimalist-luxury-villa');
  expect(await (await request.get('/robots.txt')).text()).toContain('/admin');
  await page.goto('/admin/login');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
});

test('contact form validates and keeps what was typed', async ({ page }) => {
  await page.goto('/contact');
  await page.getByLabel('Name *').fill('A');
  await page.getByLabel('Email *').fill('not-an-email');
  await page.getByLabel('Message *').fill('Short');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.getByText('Please check the highlighted fields.')).toBeFocused();
  await expect(page.getByText('Please enter a valid email address.')).toBeVisible();
  await expect(page.getByLabel('Email *')).toHaveValue('not-an-email');
});

test('contact form stores an enquiry', async ({ page }) => {
  test.skip(!process.env.E2E_SUBMIT, 'Writes to the connected database. Set E2E_SUBMIT=1 to run it.');
  await page.goto('/contact');
  await page.getByLabel('Name *').fill('Automated test');
  await page.getByLabel('Email *').fill('e2e-test@example.com');
  await page.getByLabel('Project type').selectOption({ index: 1 });
  await page.getByLabel('Budget range').selectOption({ index: 1 });
  await page.getByLabel('Message *').fill('This is an automated test of the contact form. It is safe to delete.');
  await page.getByRole('button', { name: 'Send message' }).click();
  await expect(page.locator('[role="status"]').filter({ has: page.locator('svg') })).toBeVisible();
});
